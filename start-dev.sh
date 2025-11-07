#!/bin/bash

# 分子模拟项目接单平台 - 本地开发启动脚本

echo "==================================="
echo "  分子模拟项目接单平台 - 本地开发"
echo "==================================="
echo ""

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "错误: 未找到 Node.js，请先安装 Node.js 18+"
    exit 1
fi

echo "✓ Node.js 版本: $(node --version)"
echo ""

# 检查 MySQL
if ! command -v mysql &> /dev/null; then
    echo "错误: 未找到 MySQL，请先安装 MySQL 8.0+"
    exit 1
fi

echo "✓ MySQL 已安装"
echo ""

# 启动后端
echo "启动后端服务..."
cd backend

# 安装依赖（如果需要）
if [ ! -d "node_modules" ]; then
    echo "安装后端依赖..."
    npm install
fi

# 检查 .env 文件
if [ ! -f ".env" ]; then
    echo "警告: 未找到 .env 文件，请复制 .env.example 并配置数据库信息"
    echo "cp .env.example .env"
    echo ""
fi

# 启动后端（后台运行）
npm run dev &
BACKEND_PID=$!
echo "✓ 后端服务启动中 (PID: $BACKEND_PID)"
echo ""

# 等待后端启动
sleep 3

# 启动前端
echo "启动前端服务..."
cd ../molecular-simulation-platform

# 安装依赖（如果需要）
if [ ! -d "node_modules" ]; then
    echo "安装前端依赖..."
    npm install
fi

echo "✓ 前端服务启动中..."
echo ""
echo "==================================="
echo "  服务地址:"
echo "  - 前端: http://localhost:5173"
echo "  - 后端: http://localhost:3001"
echo "==================================="
echo ""
echo "按 Ctrl+C 停止所有服务"
echo ""

# 启动前端
npm run dev

# 当前端停止时，也停止后端
echo "正在停止后端服务..."
kill $BACKEND_PID 2>/dev/null

echo "所有服务已停止"
