import express from 'express';
import { body } from 'express-validator';
import { createMilestone, updateMilestoneStatus, submitMilestone } from '../controllers/milestoneController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// 创建里程碑
router.post(
  '/',
  authenticate,
  [
    body('project_id').notEmpty().withMessage('项目ID不能为空'),
    body('title').notEmpty().withMessage('里程碑标题不能为空'),
    body('percentage').isFloat({ min: 0, max: 100 }).withMessage('百分比必须在0-100之间'),
    body('amount').isFloat({ min: 0 }).withMessage('金额必须大于0'),
    body('order_index').isInt({ min: 1 }).withMessage('排序索引必须大于0')
  ],
  createMilestone
);

// 更新里程碑状态
router.put('/:id/status', authenticate, updateMilestoneStatus);

// 提交里程碑
router.post(
  '/:id/submit',
  authenticate,
  [body('deliverables').optional().isArray()],
  submitMilestone
);

export default router;
