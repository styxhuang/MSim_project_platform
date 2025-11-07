import express from 'express';
import { getNotifications, markAsRead, markAllAsRead, deleteNotification } from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// 获取通知列表
router.get('/', authenticate, getNotifications);

// 标记为已读
router.patch('/:id/read', authenticate, markAsRead);

// 全部标记为已读
router.patch('/read-all', authenticate, markAllAsRead);

// 删除通知
router.delete('/:id', authenticate, deleteNotification);

export default router;
