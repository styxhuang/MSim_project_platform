import { query } from '../config/database.js';

export const getNotifications = async (req, res) => {
  try {
    const { is_read } = req.query;
    let sql = 'SELECT * FROM notifications WHERE user_id = ?';
    const params = [req.user.id];

    if (is_read !== undefined) {
      sql += ' AND is_read = ?';
      params.push(is_read === 'true');
    }

    sql += ' ORDER BY created_at DESC';

    const notifications = await query(sql, params);
    res.json(notifications);
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: '获取通知失败' });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const notifications = await query('SELECT * FROM notifications WHERE id = ?', [id]);
    if (notifications.length === 0) {
      return res.status(404).json({ error: '通知不存在' });
    }

    if (notifications[0].user_id !== req.user.id) {
      return res.status(403).json({ error: '没有权限修改此通知' });
    }

    await query('UPDATE notifications SET is_read = true WHERE id = ?', [id]);
    res.json({ message: '已标记为已读' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ error: '操作失败' });
  }
};

export const markAllAsRead = async (req, res) => {
  try {
    await query('UPDATE notifications SET is_read = true WHERE user_id = ?', [req.user.id]);
    res.json({ message: '所有通知已标记为已读' });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({ error: '操作失败' });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;

    const notifications = await query('SELECT * FROM notifications WHERE id = ?', [id]);
    if (notifications.length === 0) {
      return res.status(404).json({ error: '通知不存在' });
    }

    if (notifications[0].user_id !== req.user.id) {
      return res.status(403).json({ error: '没有权限删除此通知' });
    }

    await query('DELETE FROM notifications WHERE id = ?', [id]);
    res.json({ message: '通知已删除' });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ error: '删除失败' });
  }
};
