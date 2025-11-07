import { query } from '../config/database.js';

export const getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let stats = {};
    let recentProjects = [];

    if (userRole === 'client') {
      // 客户统计
      const projectStats = await query(
        `SELECT
           COUNT(*) as total_projects,
           SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as open_projects,
           SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END) as assigned_projects,
           SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_projects,
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_projects
         FROM projects WHERE client_id = ?`,
        [userId]
      );

      const paymentStats = await query(
        `SELECT
           SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END) as total_spent
         FROM payments WHERE client_id = ?`,
        [userId]
      );

      stats = {
        ...projectStats[0],
        total_spent: paymentStats[0].total_spent || 0
      };

      recentProjects = await query(
        `SELECT p.*, u.username as engineer_name
         FROM projects p
         LEFT JOIN users u ON p.assigned_engineer_id = u.id
         WHERE p.client_id = ?
         ORDER BY p.created_at DESC
         LIMIT 5`,
        [userId]
      );
    } else if (userRole === 'engineer') {
      // 工程师统计
      const projectStats = await query(
        `SELECT
           COUNT(*) as total_projects,
           SUM(CASE WHEN status = 'assigned' THEN 1 ELSE 0 END) as assigned_projects,
           SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_projects,
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_projects
         FROM projects WHERE assigned_engineer_id = ?`,
        [userId]
      );

      const paymentStats = await query(
        `SELECT
           SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END) as total_earned,
           COUNT(DISTINCT project_id) as paid_projects
         FROM payments WHERE engineer_id = ?`,
        [userId]
      );

      const reviewStats = await query(
        `SELECT
           AVG(rating) as avg_rating,
           COUNT(*) as total_reviews
         FROM reviews WHERE reviewee_id = ?`,
        [userId]
      );

      stats = {
        ...projectStats[0],
        total_earned: paymentStats[0].total_earned || 0,
        avg_rating: reviewStats[0].avg_rating || 0,
        total_reviews: reviewStats[0].total_reviews || 0
      };

      recentProjects = await query(
        `SELECT p.*, u.username as client_name
         FROM projects p
         JOIN users u ON p.client_id = u.id
         WHERE p.assigned_engineer_id = ?
         ORDER BY p.created_at DESC
         LIMIT 5`,
        [userId]
      );
    } else if (userRole === 'admin') {
      // 管理员统计
      const userStats = await query(
        `SELECT
           COUNT(*) as total_users,
           SUM(CASE WHEN role = 'client' THEN 1 ELSE 0 END) as client_count,
           SUM(CASE WHEN role = 'engineer' THEN 1 ELSE 0 END) as engineer_count,
           SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admin_count
         FROM users`
      );

      const projectStats = await query(
        `SELECT
           COUNT(*) as total_projects,
           SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as open_projects,
           SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_projects,
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_projects
         FROM projects`
      );

      const paymentStats = await query(
        `SELECT
           SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END) as total_revenue,
           COUNT(*) as total_payments
         FROM payments`
      );

      stats = {
        ...userStats[0],
        ...projectStats[0],
        total_revenue: paymentStats[0].total_revenue || 0,
        total_payments: paymentStats[0].total_payments || 0
      };

      recentProjects = await query(
        `SELECT p.*, c.username as client_name, e.username as engineer_name
         FROM projects p
         JOIN users c ON p.client_id = c.id
         LEFT JOIN users e ON p.assigned_engineer_id = e.id
         ORDER BY p.created_at DESC
         LIMIT 5`
      );
    }

    // 获取未读通知数
    const unreadCount = await query(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = false',
      [userId]
    );

    res.json({
      stats,
      recent_projects: recentProjects,
      unread_notifications: unreadCount[0].count
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: '获取仪表盘数据失败' });
  }
};
