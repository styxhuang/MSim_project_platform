import express from 'express';
import { body } from 'express-validator';
import { register, login, getProfile, updateProfile } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// 注册
router.post(
  '/register',
  [
    body('email').isEmail().withMessage('请输入有效的邮箱地址'),
    body('username').isLength({ min: 3 }).withMessage('用户名至少3个字符'),
    body('password').isLength({ min: 6 }).withMessage('密码至少6个字符'),
    body('full_name').notEmpty().withMessage('请输入姓名'),
    body('role').isIn(['client', 'engineer']).withMessage('角色必须是客户或工程师')
  ],
  register
);

// 登录
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('请输入有效的邮箱地址'),
    body('password').notEmpty().withMessage('请输入密码')
  ],
  login
);

// 获取个人资料
router.get('/profile', authenticate, getProfile);

// 更新个人资料
router.put('/profile', authenticate, updateProfile);

export default router;
