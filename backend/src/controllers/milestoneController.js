import { query, transaction } from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

export const createMilestone = async (req, res) => {
  try {
    const { project_id, title, description, order_index, percentage, amount, due_date, deliverables } = req.body;

    // 验证项目是否存在
    const projects = await query('SELECT * FROM projects WHERE id = ?', [project_id]);
    if (projects.length === 0) {
      return res.status(404).json({ error: '项目不存在' });
    }

    // 只有分配的工程师可以创建里程碑
    const project = projects[0];
    if (project.assigned_engineer_id !== req.user.id) {
      return res.status(403).json({ error: '没有权限为此项目创建里程碑' });
    }

    const milestoneId = uuidv4();
    await query(
      `INSERT INTO milestones (id, project_id, title, description, order_index, percentage, amount, due_date, deliverables, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'engineer_editing')`,
      [milestoneId, project_id, title, description || '', order_index, percentage, amount, due_date, JSON.stringify(deliverables || [])]
    );

    const milestones = await query('SELECT * FROM milestones WHERE id = ?', [milestoneId]);
    res.status(201).json(milestones[0]);
  } catch (error) {
    console.error('Create milestone error:', error);
    res.status(500).json({ error: '创建里程碑失败' });
  }
};

export const updateMilestoneStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const milestones = await query('SELECT * FROM milestones WHERE id = ?', [id]);
    if (milestones.length === 0) {
      return res.status(404).json({ error: '里程碑不存在' });
    }

    const milestone = milestones[0];
    const projects = await query('SELECT * FROM projects WHERE id = ?', [milestone.project_id]);

    // 检查权限：客户或分配的工程师可以更新
    if (projects[0].client_id !== req.user.id && projects[0].assigned_engineer_id !== req.user.id) {
      return res.status(403).json({ error: '没有权限修改此里程碑' });
    }

    await query('UPDATE milestones SET status = ? WHERE id = ?', [status, id]);

    // 如果是已批准，触发支付
    if (status === 'approved') {
      await triggerPayment(milestone, projects[0], req.user.id);
    }

    res.json({ message: '里程碑状态已更新' });
  } catch (error) {
    console.error('Update milestone status error:', error);
    res.status(500).json({ error: '更新失败' });
  }
};

const triggerPayment = async (milestone, project, approvedBy) => {
  // 创建支付记录
  const paymentId = uuidv4();
  const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  await query(
    `INSERT INTO payments (id, project_id, milestone_id, client_id, engineer_id, amount, status, transaction_id, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, 'completed', ?, NOW())`,
    [paymentId, milestone.project_id, milestone.id, project.client_id, project.assigned_engineer_id, milestone.amount, transactionId]
  );

  // 更新里程碑支付日期
  await query('UPDATE milestones SET payment_date = NOW() WHERE id = ?', [milestone.id]);

  // 发送通知
  const notificationId = uuidv4();
  await query(
    `INSERT INTO notifications (id, user_id, title, content, type)
     VALUES (?, ?, ?, ?, 'payment')`,
    [notificationId, project.assigned_engineer_id, '里程碑支付完成', `您的里程碑「${milestone.title}」已支付，金额：¥${milestone.amount}`]
  );
};

export const submitMilestone = async (req, res) => {
  try {
    const { id } = req.params;
    const { deliverables } = req.body;

    const milestones = await query('SELECT * FROM milestones WHERE id = ?', [id]);
    if (milestones.length === 0) {
      return res.status(404).json({ error: '里程碑不存在' });
    }

    const milestone = milestones[0];
    const projects = await query('SELECT * FROM projects WHERE id = ?', [milestone.project_id]);

    // 只有分配的工程师可以提交
    if (projects[0].assigned_engineer_id !== req.user.id) {
      return res.status(403).json({ error: '没有权限提交此里程碑' });
    }

    await query(
      'UPDATE milestones SET status = ?, deliverables = ? WHERE id = ?',
      ['submitted', JSON.stringify(deliverables || []), id]
    );

    // 通知客户
    const notificationId = uuidv4();
    await query(
      `INSERT INTO notifications (id, user_id, title, content, type)
       VALUES (?, ?, ?, ?, 'milestone')`,
      [notificationId, projects[0].client_id, '里程碑待确认', `工程师已提交里程碑「${milestone.title}」，请验收`]
    );

    res.json({ message: '里程碑已提交，等待客户确认' });
  } catch (error) {
    console.error('Submit milestone error:', error);
    res.status(500).json({ error: '提交失败' });
  }
};
