import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';

export const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({ error: '未提供认证令牌' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await query('SELECT * FROM users WHERE id = ?', [decoded.userId]);

    if (!user || user.length === 0) {
      return res.status(401).json({ error: '用户不存在' });
    }

    req.user = user[0];
    next();
  } catch (error) {
    return res.status(401).json({ error: '认证失败' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: '未认证' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: '没有权限访问此资源' });
    }

    next();
  };
};
