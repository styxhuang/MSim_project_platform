import express from 'express';
import { body } from 'express-validator';
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  publishProject,
  createMilestone,
  applyToProject,
  acceptApplication
} from '../controllers/projectController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// 获取项目列表
router.get('/', getProjects);

// 获取项目详情
router.get('/:id', getProjectById);

// 创建项目（仅客户）
router.post(
  '/',
  authenticate,
  authorize('client'),
  [
    body('title').notEmpty().withMessage('请输入项目标题'),
    body('description').notEmpty().withMessage('请输入项目描述'),
    body('category').isIn(['MD', 'DOCKING', 'QM', 'ANALYSIS', 'VISUALIZATION']).withMessage('无效的项目类型'),
    body('difficulty_level').isInt({ min: 1, max: 5 }).withMessage('难度等级必须是1-5'),
    body('budget_min').isFloat({ min: 0 }).withMessage('最低预算必须大于0'),
    body('budget_max').isFloat({ min: 0 }).withMessage('最高预算必须大于0')
  ],
  createProject
);

// 更新项目
router.put('/:id', authenticate, updateProject);

// 发布项目
router.post('/:id/publish', authenticate, publishProject);

// 创建里程碑
router.post('/milestones', authenticate, createMilestone);

// 申请项目（仅工程师）
router.post(
  '/:project_id/apply',
  authenticate,
  authorize('engineer'),
  [
    body('proposal').notEmpty().withMessage('请输入项目提案'),
    body('timeline').isInt({ min: 1 }).withMessage('请输入有效的工期'),
    body('proposed_budget').isFloat({ min: 0 }).withMessage('请输入有效的报价')
  ],
  applyToProject
);

// 接受申请（仅客户）
router.post('/applications/:id/accept', authenticate, authorize('client'), acceptApplication);

export default router;
