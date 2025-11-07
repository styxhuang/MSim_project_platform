# 分子模拟项目接单平台

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0+-blue.svg)](https://www.mysql.com/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org/)

一个连接分子模拟领域客户与工程师的完整接单平台，支持项目发布、接单、里程碑管理等功能。

> **从 Supabase 迁移到 MySQL + Node.js 的完全本地化版本**

## ✨ 功能特性

### 核心功能
- 👤 **用户认证系统** - 基于 JWT 的安全认证
- 📋 **项目管理** - 项目发布、搜索、筛选
- 🎯 **里程碑管理** - 分阶段验收和付款
- 💬 **实时消息** - Socket.io 实时通信
- 🔔 **通知系统** - 实时通知推送
- 📊 **仪表盘** - 个性化数据统计
- 💰 **虚拟支付** - 完整的支付流程

### 用户角色
- 👨‍💼 **客户** - 发布项目、选择工程师、验收成果
- 👨‍💻 **工程师** - 申请项目、提交交付物
- 👨‍💻 **管理员** - 平台管理、数据统计

### 项目类型
- 🔬 **MD** - 分子动力学模拟
- 🎯 **DOCKING** - 分子对接
- ⚛️ **QM** - 量子力学计算
- 📈 **ANALYSIS** - 数据分析
- 🎨 **VISUALIZATION** - 结果可视化

## 🏗️ 技术架构

### 后端
- **Node.js + Express.js** - RESTful API 服务
- **MySQL 8.0** - 关系型数据库
- **JWT** - 无状态认证
- **Socket.io** - WebSocket 实时通信
- **bcryptjs** - 密码加密

### 前端
- **React 18** - 用户界面
- **TypeScript** - 类型安全
- **Vite** - 快速构建
- **TailwindCSS** - 实用优先的 CSS 框架
- **React Router** - 客户端路由
- **React Query** - 数据获取
- **React Hot Toast** - 消息提示

## 🚀 快速开始

### 前提条件
- Node.js 18+
- MySQL 8.0+
- npm 或 pnpm

### 1. 克隆项目
```bash
git clone <repository-url>
cd MSim_project_platform
```

### 2. 创建数据库
```bash
mysql -u root -p -e "CREATE DATABASE msim_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p msim_platform < backend/database/schema.sql
```

### 3. 配置后端
```bash
cd backend
cp .env.example .env
# 编辑 .env 文件，设置数据库密码等配置
```

### 4. 启动服务
```bash
cd ..
./start-dev.sh
```

### 5. 访问应用
打开浏览器：http://localhost:5173

## 📋 测试账户

系统已预置以下测试账户：

| 角色 | 邮箱 | 密码 | 说明 |
|------|------|------|------|
| 管理员 | admin@platform.com | admin123 | 平台管理员 |
| 客户 | client1@university.edu | password123 | 王研究员 |
| 客户 | client2@pharma.com | password123 | 李经理 |
| 工程师 | engineer1@molsim.com | password123 | 张博士 |
| 工程师 | engineer2@docking.com | password123 | 刘工程师 |

## 📁 项目结构

```
/Users/dp/Ming/code/MSim_project_platform/
├── 📁 backend/                    # Node.js 后端 API
│   ├── 📁 src/
│   │   ├── 📁 config/            # 配置文件
│   │   │   └── database.js       # MySQL 连接池
│   │   ├── 📁 controllers/       # 控制器
│   │   │   ├── authController.js         # 认证
│   │   │   ├── projectController.js      # 项目
│   │   │   ├── milestoneController.js    # 里程碑
│   │   │   ├── notificationController.js # 通知
│   │   │   └── dashboardController.js    # 仪表盘
│   │   ├── 📁 middleware/        # 中间件
│   │   │   └── auth.js           # JWT 认证
│   │   ├── 📁 routes/            # 路由
│   │   │   ├── auth.js
│   │   │   ├── projects.js
│   │   │   ├── milestones.js
│   │   │   ├── notifications.js
│   │   │   └── dashboard.js
│   │   ├── 📁 utils/             # 工具函数
│   │   │   ├── jwt.js            # JWT 工具
│   │   │   └── migrate.js        # 数据库初始化
│   │   └── server.js             # 服务器入口
│   ├── 📁 database/
│   │   └── schema.sql            # MySQL 数据库结构
│   ├── package.json
│   └── .env                      # 环境变量
│
├── 📁 molecular-simulation-platform/  # React 前端
│   ├── 📁 src/
│   │   ├── 📁 lib/
│   │   │   ├── api.ts            # API 客户端
│   │   │   ├── supabase.ts       # (已弃用)
│   │   │   └── utils.ts          # 工具函数
│   │   ├── 📁 contexts/
│   │   │   └── AuthContext.tsx   # 认证上下文
│   │   ├── 📁 pages/             # 页面组件
│   │   │   ├── LoginPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── ProjectsPage.tsx
│   │   │   ├── ProjectDetailPage.tsx
│   │   │   ├── NotificationsPage.tsx
│   │   │   └── ProfilePage.tsx
│   │   ├── 📁 components/        # 公共组件
│   │   └── App.tsx
│   └── package.json
│
├── 📄 README.md                  # 项目说明
├── 📄 QUICK_START.md            # 快速开始
├── 📄 local-setup-guide.md      # 详细部署指南
└── 📄 start-dev.sh              # 开发启动脚本
```

## 🔌 API 文档

### 认证 API

#### 用户登录
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### 用户注册
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "username": "username",
  "full_name": "Full Name",
  "password": "password123",
  "role": "client",
  "organization": "Organization"
}
```

#### 获取用户资料
```http
GET /api/auth/profile
Authorization: Bearer <token>
```

### 项目 API

#### 获取项目列表
```http
GET /api/projects?status=open&category=MD&search=keyword
```

#### 创建项目
```http
POST /api/projects
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "项目标题",
  "description": "项目描述",
  "category": "MD",
  "difficulty_level": 3,
  "estimated_duration": 30,
  "budget_min": 10000,
  "budget_max": 20000
}
```

#### 申请项目
```http
POST /api/projects/{project_id}/apply
Authorization: Bearer <token>
Content-Type: application/json

{
  "proposal": "项目提案",
  "timeline": 30,
  "proposed_budget": 15000
}
```

### 里程碑 API

#### 更新里程碑状态
```http
PUT /api/milestones/{id}/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "approved"
}
```

#### 提交里程碑
```http
POST /api/milestones/{id}/submit
Authorization: Bearer <token>
Content-Type: application/json

{
  "deliverables": ["文件1", "文件2"]
}
```

### 通知 API

#### 获取通知列表
```http
GET /api/notifications?is_read=false
Authorization: Bearer <token>
```

#### 标记为已读
```http
PATCH /api/notifications/{id}/read
Authorization: Bearer <token>
```

### 仪表盘 API

#### 获取仪表盘数据
```http
GET /api/dashboard
Authorization: Bearer <token>
```

## 🗄️ 数据库架构

### 核心表

- **users** - 用户表
- **projects** - 项目表
- **milestones** - 里程碑表
- **project_applications** - 项目申请表
- **messages** - 消息表
- **reviews** - 评价表
- **notifications** - 通知表
- **payments** - 支付表
- **project_files** - 项目文件表
- **admin_logs** - 管理员日志表

## 🛠️ 开发指南

### 启动开发服务

```bash
# 使用启动脚本
./start-dev.sh

# 或手动启动
# 终端 1 - 后端
cd backend
npm run dev

# 终端 2 - 前端
cd molecular-simulation-platform
npm run dev
```

### 数据库操作

```bash
# 初始化数据库
cd backend
npm run migrate

# 导入数据
mysql -u root -p msim_platform < database/schema.sql
```

### 添加新 API 端点

1. 创建控制器：`backend/src/controllers/newController.js`
2. 添加路由：`backend/src/routes/new.js`
3. 在 `server.js` 中注册路由
4. 在 `frontend/src/lib/api.ts` 中添加 API 方法
5. 更新前端类型定义

## 🧪 测试

### 手动测试
1. 使用预置的测试账户登录
2. 创建项目（客户）
3. 申请项目（工程师）
4. 接受申请（客户）
5. 提交里程碑（工程师）
6. 确认里程碑（客户）
7. 虚拟支付完成

### API 测试
可以使用 Postman 或 curl 测试 API：

```bash
# 登录
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@platform.com", "password": "admin123"}'
```

## 📦 部署

### 生产环境部署

1. **配置环境变量**
   ```bash
   # 后端 .env
   NODE_ENV=production
   JWT_SECRET=your-production-secret
   DB_HOST=your-db-host
   ```

2. **构建前端**
   ```bash
   cd molecular-simulation-platform
   npm run build
   ```

3. **启动后端**
   ```bash
   cd backend
   npm start
   ```

4. **配置反向代理**
   - Nginx 配置示例
   - SSL 证书
   - 域名解析

### Docker 部署（计划中）

```dockerfile
# 即将支持 Docker 部署
```

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

### 开发流程
1. Fork 本仓库
2. 创建特性分支：`git checkout -b feature/new-feature`
3. 提交修改：`git commit -am 'Add new feature'`
4. 推送分支：`git push origin feature/new-feature`
5. 提交 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 👥 团队

- **开发者** - 分子模拟平台团队

## 🙏 致谢

- React 团队
- Express.js 社区
- MySQL 团队
- 所有贡献者

## 📞 联系方式

如有问题，请提交 [Issue](../../issues)

## 🔮 路线图

### v2.0
- [ ] 文件上传功能
- [ ] 邮件通知系统
- [ ] 评价系统完善
- [ ] 移动端适配

### v2.1
- [ ] 单元测试覆盖
- [ ] E2E 测试
- [ ] CI/CD 集成
- [ ] 性能监控

### v2.2
- [ ] Docker 部署
- [ ] Kubernetes 支持
- [ ] 微服务架构
- [ ] GraphQL API

---

**⭐ 如果这个项目对你有帮助，请给它一个星标！**
