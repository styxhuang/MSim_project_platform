import bcrypt from 'bcryptjs';
import { query } from '../config/database.js';
import { generateToken } from '../utils/jwt.js';
import { v4 as uuidv4 } from 'uuid';

export const register = async (req, res) => {
  try {
    const { email, username, full_name, password, role, organization, experience_years, specializations } = req.body;

    // 检查用户是否已存在
    const existingUser = await query('SELECT id FROM users WHERE email = ? OR username = ?', [email, username]);
    if (existingUser.length > 0) {
      return res.status(400).json({ error: '邮箱或用户名已存在' });
    }

    // 加密密码
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // 创建用户
    const userId = uuidv4();
    await query(
      `INSERT INTO users (id, email, username, full_name, password_hash, role, organization, experience_years, specializations, verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, true)`,
      [userId, email, username, full_name, password_hash, role, organization, experience_years, JSON.stringify(specializations || [])]
    );

    // 获取创建的用户
    const newUser = await query('SELECT id, email, username, full_name, role, organization, verified FROM users WHERE id = ?', [userId]);

    res.status(201).json({
      message: '注册成功',
      user: newUser[0]
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: '注册失败' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 查找用户
    const users = await query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(401).json({ error: '邮箱或密码错误' });
    }

    const user = users[0];

    // 验证密码
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: '邮箱或密码错误' });
    }

    // 更新最后登录时间
    await query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

    // 生成 token
    const token = generateToken(user.id);

    // 返回用户信息（不包含密码）
    const { password_hash, ...userInfo } = user;

    res.json({
      message: '登录成功',
      token,
      user: userInfo
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: '登录失败' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const users = await query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }

    const { password_hash, ...userInfo } = users[0];
    res.json(userInfo);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: '获取用户信息失败' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { phone, bio, organization, experience_years, specializations } = req.body;

    await query(
      `UPDATE users
       SET phone = ?, bio = ?, organization = ?, experience_years = ?, specializations = ?
       WHERE id = ?`,
      [phone, bio, organization, experience_years, JSON.stringify(specializations || []), req.user.id]
    );

    const users = await query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    const { password_hash, ...userInfo } = users[0];

    res.json({
      message: '更新成功',
      user: userInfo
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: '更新失败' });
  }
};
