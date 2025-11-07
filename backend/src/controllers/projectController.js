import { query, transaction } from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

export const createProject = async (req, res) => {
  try {
    const { title, description, category, difficulty_level, estimated_duration, budget_min, budget_max, deadline, required_files, deliverables, status } = req.body;

    const projectId = uuidv4();
    await query(
      `INSERT INTO projects (id, client_id, title, description, category, difficulty_level, estimated_duration, budget_min, budget_max, deadline, status, required_files, deliverables)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [projectId, req.user.id, title, description, category, difficulty_level, estimated_duration, budget_min, budget_max, deadline, status || 'draft', JSON.stringify(required_files || []), JSON.stringify(deliverables || [])]
    );

    const projects = await query('SELECT * FROM projects WHERE id = ?', [projectId]);
    res.status(201).json(projects[0]);
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: '创建项目失败' });
  }
};

export const getProjects = async (req, res) => {
  try {
    const { status, category, search } = req.query;
    let sql = 'SELECT p.*, u.username as client_name FROM projects p JOIN users u ON p.client_id = u.id WHERE 1=1';
    const params = [];

    if (status) {
      sql += ' AND p.status = ?';
      params.push(status);
    }

    if (category) {
      sql += ' AND p.category = ?';
      params.push(category);
    }

    if (search) {
      sql += ' AND (p.title LIKE ? OR p.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY p.created_at DESC';

    const projects = await query(sql, params);
    res.json(projects);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: '获取项目列表失败' });
  }
};

export const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    const projects = await query(
      `SELECT p.*, c.username as client_name, c.full_name as client_full_name,
              e.username as engineer_name, e.full_name as engineer_full_name
       FROM projects p
       JOIN users c ON p.client_id = c.id
       LEFT JOIN users e ON p.assigned_engineer_id = e.id
       WHERE p.id = ?`,
      [id]
    );

    if (projects.length === 0) {
      return res.status(404).json({ error: '项目不存在' });
    }

    const project = projects[0];

    // 获取里程碑
    const milestones = await query('SELECT * FROM milestones WHERE project_id = ? ORDER BY order_index', [id]);

    // 获取申请
    const applications = await query(
      `SELECT a.*, u.username, u.full_name, u.organization
       FROM project_applications a
       JOIN users u ON a.engineer_id = u.id
       WHERE a.project_id = ?`,
      [id]
    );

    res.json({
      ...project,
      milestones,
      applications
    });
  } catch (error) {
    console.error('Get project by id error:', error);
    res.status(500).json({ error: '获取项目详情失败' });
  }
};

export const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, category, difficulty_level, estimated_duration, budget_min, budget_max, deadline, status } = req.body;

    // 检查权限
    const projects = await query('SELECT * FROM projects WHERE id = ?', [id]);
    if (projects.length === 0) {
      return res.status(404).json({ error: '项目不存在' });
    }

    if (projects[0].client_id !== req.user.id) {
      return res.status(403).json({ error: '没有权限修改此项目' });
    }

    await query(
      `UPDATE projects
       SET title = ?, description = ?, category = ?, difficulty_level = ?, estimated_duration = ?,
           budget_min = ?, budget_max = ?, deadline = ?, status = ?
       WHERE id = ?`,
      [title, description, category, difficulty_level, estimated_duration, budget_min, budget_max, deadline, status, id]
    );

    const updatedProjects = await query('SELECT * FROM projects WHERE id = ?', [id]);
    res.json(updatedProjects[0]);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ error: '更新项目失败' });
  }
};

export const publishProject = async (req, res) => {
  try {
    const { id } = req.params;

    const projects = await query('SELECT * FROM projects WHERE id = ?', [id]);
    if (projects.length === 0) {
      return res.status(404).json({ error: '项目不存在' });
    }

    if (projects[0].client_id !== req.user.id) {
      return res.status(403).json({ error: '没有权限发布此项目' });
    }

    await query('UPDATE projects SET status = ? WHERE id = ?', ['open', id]);
    res.json({ message: '项目已发布' });
  } catch (error) {
    console.error('Publish project error:', error);
    res.status(500).json({ error: '发布项目失败' });
  }
};

export const createMilestone = async (req, res) => {
  try {
    const { project_id, title, description, order_index, percentage, amount, due_date, deliverables } = req.body;

    const milestoneId = uuidv4();
    await query(
      `INSERT INTO milestones (id, project_id, title, description, order_index, percentage, amount, due_date, deliverables)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [milestoneId, project_id, title, description, order_index, percentage, amount, due_date, JSON.stringify(deliverables || [])]
    );

    const milestones = await query('SELECT * FROM milestones WHERE id = ?', [milestoneId]);
    res.status(201).json(milestones[0]);
  } catch (error) {
    console.error('Create milestone error:', error);
    res.status(500).json({ error: '创建里程碑失败' });
  }
};

export const applyToProject = async (req, res) => {
  try {
    const { project_id } = req.params;  // 从 URL 参数获取
    const { proposal, timeline, proposed_budget } = req.body;  // 从请求体获取

    // 验证必填参数
    if (!proposal) {
      return res.status(400).json({ error: '申请方案不能为空' });
    }

    // 检查是否已经申请过
    const existing = await query(
      'SELECT id FROM project_applications WHERE project_id = ? AND engineer_id = ?',
      [project_id, req.user.id]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: '已经申请过此项目' });
    }

    const applicationId = uuidv4();
    await query(
      `INSERT INTO project_applications (id, project_id, engineer_id, proposal, timeline, proposed_budget)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        applicationId,
        project_id,
        req.user.id,
        proposal || '',
        timeline || 30,  // 默认30天
        proposed_budget || 0  // 默认0元
      ]
    );

    // 创建通知
    const project = await query('SELECT client_id, title FROM projects WHERE id = ?', [project_id]);
    if (project.length > 0) {
      const notificationId = uuidv4();
      await query(
        `INSERT INTO notifications (id, user_id, title, content, type)
         VALUES (?, ?, ?, ?, 'project')`,
        [notificationId, project[0].client_id, '新的项目申请', `工程师 ${req.user.username} 申请了您的项目「${project[0].title}」`]
      );
    }

    res.status(201).json({ message: '申请提交成功' });
  } catch (error) {
    console.error('Apply to project error:', error);

    // 检查是否是唯一性约束违反
    if (error.code === '23505') {
      return res.status(400).json({ error: '已经申请过此项目' });
    }

    res.status(500).json({ error: '提交申请失败' });
  }
};

export const acceptApplication = async (req, res) => {
  try {
    const { id } = req.params;

    return await transaction(async (connection) => {
      // 获取申请信息
      const applications = await connection.query(
        'SELECT * FROM project_applications WHERE id = ?',
        [id]
      );
      if (applications[0].length === 0) {
        throw new Error('申请不存在');
      }

      const application = applications[0][0];

      // 更新申请状态
      await connection.query(
        'UPDATE project_applications SET status = ?, responded_at = NOW() WHERE id = ?',
        ['accepted', id]
      );

      // 拒绝其他申请
      await connection.query(
        'UPDATE project_applications SET status = ? WHERE project_id = ? AND id != ?',
        ['rejected', application.project_id, id]
      );

      // 更新项目状态
      await connection.query(
        'UPDATE projects SET status = ?, assigned_engineer_id = ? WHERE id = ?',
        ['assigned', application.engineer_id, application.project_id]
      );

      res.json({ message: '已接受申请' });
    });
  } catch (error) {
    console.error('Accept application error:', error);
    res.status(500).json({ error: '接受申请失败' });
  }
};
