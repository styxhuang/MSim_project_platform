# 分子模拟项目接单平台 - 本地化部署指南

## 项目概述

本项目已从 Supabase 在线数据库迁移到 MySQL + Node.js 后端架构，实现完全本地化运行。

## 技术栈

### 后端
- **数据库**: MySQL 8.0+
- **运行环境**: Node.js 18+
- **框架**: Express.js
- **认证**: JWT
- **WebSocket**: Socket.io

### 前端
- **框架**: React 18 + TypeScript
- **状态管理**: React Context
- **路由**: React Router v6
- **样式**: TailwindCSS
- **构建工具**: Vite

## 部署步骤

### 1. 安装依赖

#### 后端依赖
```bash
cd backend
npm install
```

#### 前端依赖
```bash
cd molecular-simulation-platform
npm install
```

### 2. 配置 MySQL 数据库

#### 2.1 安装 MySQL
确保系统已安装 MySQL 8.0 或更高版本。

#### 2.2 创建数据库
```bash
mysql -u root -p
```

在 MySQL 命令行中执行：
```sql
CREATE DATABASE msim_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### 2.3 导入数据库结构
```bash
mysql -u root -p msim_platform < database/schema.sql
```

#### 2.4 配置后端环境变量
编辑 `backend/.env` 文件：
```env
PORT=3001
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=msim_platform

JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

UPLOAD_PATH=./uploads
MAX_FILE_SIZE=52428800

FRONTEND_URL=http://localhost:5173
```

### 3. 启动服务

#### 启动后端服务
```bash
cd backend
npm run dev
```
后端 API 将运行在 http://localhost:3001

#### 启动前端服务
```bash
cd molecular-simulation-platform
npm run dev
```
前端应用将运行在 http://localhost:5173

### 4. 访问应用

打开浏览器访问：http://localhost:5173

## 测试账户

系统已预置以下测试账户：

```
管理员:
- 邮箱: admin@platform.com
- 密码: admin123

客户:
- 邮箱: client1@university.edu
- 密码: password123

- 邮箱: client2@pharma.com
- 密码: password123

工程师:
- 邮箱: engineer1@molsim.com
- 密码: password123

- 邮箱: engineer2@docking.com
- 密码: password123
```

## API 文档

### 认证相关 API

#### 用户注册
```
POST /api/auth/register
Body: {
  "email": "string",
  "username": "string",
  "full_name": "string",
  "password": "string",
  "role": "client|engineer",
  "organization": "string",
  "experience_years": "number",
  "specializations": ["string"]
}
```

#### 用户登录
```
POST /api/auth/login
Body: {
  "email": "string",
  "password": "string"
}
```

#### 获取个人资料
```
GET /api/auth/profile
Headers: Authorization: Bearer <token>
```

### 项目相关 API

#### 获取项目列表
```
GET /api/projects?status=open&category=MD&search=keyword
```

#### 创建项目（仅客户）
```
POST /api/projects
Headers: Authorization: Bearer <token>
Body: {
  "title": "string",
  "description": "string",
  "category": "MD|DOCKING|QM|ANALYSIS|VISUALIZATION",
  "difficulty_level": 1-5,
  "estimated_duration": "number",
  "budget_min": "number",
  "budget_max": "number",
  "deadline": "ISO date string",
  "required_files": ["string"],
  "deliverables": ["string"]
}
```

#### 申请项目（仅工程师）
```
POST /api/projects/{project_id}/apply
Headers: Authorization: Bearer <token>
Body: {
  "proposal": "string",
  "timeline": "number",
  "proposed_budget": "number"
}
```

### 里程碑相关 API

#### 更新里程碑状态
```
PUT /api/milestones/{id}/status
Headers: Authorization: Bearer <token>
Body: {
  "status": "pending|in_progress|submitted|approved|paid"
}
```

#### 提交里程碑
```
POST /api/milestones/{id}/submit
Headers: Authorization: Bearer <token>
Body: {
  "deliverables": ["string"]
}
```

### 通知相关 API

#### 获取通知列表
```
GET /api/notifications?is_read=false
Headers: Authorization: Bearer <token>
```

#### 标记为已读
```
PATCH /api/notifications/{id}/read
Headers: Authorization: Bearer <token>
```

#### 全部标记为已读
```
PATCH /api/notifications/read-all
Headers: Authorization: Bearer <token>
```

#### 删除通知
```
DELETE /api/notifications/{id}
Headers: Authorization: Bearer <token>
```

### 仪表盘 API

#### 获取仪表盘数据
```
GET /api/dashboard
Headers: Authorization: Bearer <token>
```

## 项目结构

```
molecular-simulation-platform/
├── backend/                     # Node.js 后端
│   ├── src/
│   │   ├── config/             # 配置文件
│   │   │   └── database.js     # MySQL 连接配置
│   │   ├── controllers/        # 控制器
│   │   │   ├── authController.js
│   │   │   ├── projectController.js
│   │   │   ├── milestoneController.js
│   │   │   ├── notificationController.js
│   │   │   └── dashboardController.js
│   │   ├── middleware/         # 中间件
│   │   │   └── auth.js         # 认证中间件
│   │   ├── routes/             # 路由
│   │   │   ├── auth.js
│   │   │   ├── projects.js
│   │   │   ├── milestones.js
│   │   │   ├── notifications.js
│   │   │   └── dashboard.js
│   │   ├── utils/              # 工具函数
│   │   │   └── jwt.js
│   │   └── server.js           # 服务器入口
│   ├── database/
│   │   └── schema.sql          # MySQL 数据库结构
│   ├── package.json
│   └── .env
│
└── molecular-simulation-platform/  # React 前端
    ├── src/
    │   ├── lib/
    │   │   ├── api.ts          # API 客户端
    │   │   └── supabase.ts     # (已弃用，保留兼容性)
    │   ├── contexts/
    │   │   └── AuthContext.tsx # 认证上下文
    │   ├── pages/              # 页面组件
    │   ├── components/         # 公共组件
    │   └── App.tsx
    └── package.json
```

## 主要功能

1. **用户认证系统**
   - JWT 认证
   - 角色权限管理（客户/工程师/管理员）

2. **项目管理**
   - 项目发布与管理
   - 项目搜索与筛选
   - 状态管理

3. **里程碑系统**
   - 里程碑创建与追踪
   - 状态更新
   - 虚拟支付

4. **申请与接单**
   - 工程师申请项目
   - 客户选择工程师
   - 自动通知

5. **通知系统**
   - 实时通知
   - 通知管理
   - 未读计数

6. **仪表盘**
   - 个性化统计
   - 最近项目
   - 角色相关数据

## 故障排除

### 1. 数据库连接失败
- 检查 MySQL 服务是否启动
- 验证 `.env` 中的数据库配置
- 确认数据库用户权限

### 2. API 请求失败
- 确认后端服务正在运行
- 检查前端 API_BASE_URL 配置
- 验证 JWT token 是否有效

### 3. 前端页面空白
- 检查浏览器控制台错误
- 确认前端服务正在运行
- 验证 CORS 配置

## 开发说明

### 添加新的 API 端点

1. 在 `backend/src/controllers/` 中创建控制器
2. 在 `backend/src/routes/` 中添加路由
3. 在 `frontend/src/lib/api.ts` 中添加 API 方法
4. 更新前端组件以使用新 API

### 修改数据库结构

1. 编辑 `backend/database/schema.sql`
2. 重新导入数据库
3. 更新前端类型定义

## 注意事项

1. 生产环境请修改 JWT_SECRET
2. 建议使用数据库连接池
3. 定期备份数据库
4. 启用 HTTPS（生产环境）
5. 配置防火墙规则
6. 设置适当的文件上传限制

## 下一步

1. 添加单元测试
2. 集成 CI/CD
3. 添加性能监控
4. 完善文档
5. 添加日志系统
6. 实现文件上传功能
7. 添加邮件通知
8. 完善评价系统
