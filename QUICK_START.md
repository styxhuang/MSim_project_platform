# 快速开始指南

## 系统要求
- Node.js 18+
- MySQL 8.0+
- npm 或 pnpm

## 1分钟启动

### 步骤 1: 创建数据库
```bash
mysql -u root -p -e "CREATE DATABASE msim_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p msim_platform < backend/database/schema.sql
```

### 步骤 2: 配置后端
```bash
cd backend
cp .env.example .env
# 编辑 .env 文件，修改数据库密码
```

### 步骤 3: 启动服务
```bash
cd ..
./start-dev.sh
```

### 步骤 4: 访问应用
打开浏览器：http://localhost:5173

## 测试账户

```
管理员:
- admin@platform.com / admin123

客户:
- client1@university.edu / password123
- client2@pharma.com / password123

工程师:
- engineer1@molsim.com / password123
- engineer2@docking.com / password123
```

## 目录结构
```
/Users/dp/Ming/code/MSim_project_platform/
├── backend/                    # Node.js 后端
│   ├── src/
│   │   ├── config/            # 数据库配置
│   │   ├── controllers/       # 业务逻辑
│   │   ├── middleware/        # 中间件
│   │   ├── routes/           # 路由
│   │   └── server.js         # 服务器入口
│   └── database/
│       └── schema.sql         # MySQL 架构
│
├── molecular-simulation-platform/  # React 前端
│   ├── src/
│   │   ├── lib/
│   │   │   ├── api.ts        # API 客户端
│   │   │   └── supabase.ts   # (已弃用)
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx
│   │   └── pages/            # 页面组件
│   └── package.json
│
├── local-setup-guide.md      # 详细部署指南
├── QUICK_START.md            # 本文件
└── start-dev.sh              # 启动脚本
```

## 常用命令

### 启动服务
```bash
./start-dev.sh
```

### 单独启动后端
```bash
cd backend
npm run dev
```

### 单独启动前端
```bash
cd molecular-simulation-platform
npm run dev
```

### 初始化数据库
```bash
cd backend
npm run migrate
```

## 故障排除

### 问题 1: 端口被占用
```bash
# 杀死占用端口的进程
lsof -ti:3001 | xargs kill  # 后端端口
lsof -ti:5173 | xargs kill  # 前端端口
```

### 问题 2: 数据库连接失败
- 检查 MySQL 服务：`brew services start mysql` (macOS)
- 验证 `.env` 中的数据库配置
- 确认数据库用户权限

### 问题 3: 前端请求失败
- 确认后端服务运行在 http://localhost:3001
- 检查浏览器控制台错误
- 验证 CORS 配置

## API 端点

### 认证
- POST `/api/auth/login` - 登录
- POST `/api/auth/register` - 注册
- GET `/api/auth/profile` - 获取用户信息

### 项目
- GET `/api/projects` - 获取项目列表
- GET `/api/projects/:id` - 获取项目详情
- POST `/api/projects` - 创建项目
- POST `/api/projects/:id/apply` - 申请项目

### 通知
- GET `/api/notifications` - 获取通知
- PATCH `/api/notifications/:id/read` - 标记已读
- PATCH `/api/notifications/read-all` - 全部标记已读

### 仪表盘
- GET `/api/dashboard` - 获取仪表盘数据

## 技术栈

### 后端
- Express.js - Web 框架
- MySQL2 - 数据库驱动
- JWT - 认证
- Socket.io - WebSocket
- bcryptjs - 密码加密

### 前端
- React 18 - UI 框架
- TypeScript - 类型支持
- Vite - 构建工具
- TailwindCSS - 样式框架
- React Router - 路由
- React Hot Toast - 消息提示

## 下一步

1. 文件上传功能
2. 邮件通知
3. 评价系统
4. 单元测试
5. CI/CD 集成
6. 性能优化
7. 安全加固

## 更多信息

详见 `local-setup-guide.md` - 详细部署指南
