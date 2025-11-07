import { query, pool } from '../config/database.js';
import bcrypt from 'bcryptjs';

const initializeDatabase = async () => {
  try {
    console.log('开始初始化数据库...');

    // 检查用户表是否存在
    const tables = await query('SHOW TABLES');
    console.log('现有表:', tables);

    // 如果表不存在，提示用户运行 schema.sql
    if (tables.length === 0) {
      console.log('数据库为空，请先运行: mysql -u root -p msim_platform < database/schema.sql');
      return;
    }

    // 更新测试用户的密码哈希
    const testUsers = [
      { email: 'admin@platform.com', password: 'admin123' },
      { email: 'client1@university.edu', password: 'password123' },
      { email: 'client2@pharma.com', password: 'password123' },
      { email: 'engineer1@molsim.com', password: 'password123' },
      { email: 'engineer2@docking.com', password: 'password123' }
    ];

    for (const user of testUsers) {
      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(user.password, salt);
      await query(
        'UPDATE users SET password_hash = ? WHERE email = ?',
        [password_hash, user.email]
      );
      console.log(`已更新用户 ${user.email} 的密码`);
    }

    console.log('数据库初始化完成！');
    console.log('测试账户:');
    console.log('  管理员: admin@platform.com / admin123');
    console.log('  客户: client1@university.edu / password123');
    console.log('  工程师: engineer1@molsim.com / password123');

    await pool.end();
  } catch (error) {
    console.error('数据库初始化失败:', error);
    process.exit(1);
  }
};

initializeDatabase();
