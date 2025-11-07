-- 分子模拟项目接单平台 - MySQL数据库DDL脚本
-- 创建时间: 2025-11-07
-- 数据库: MySQL 8.0+

-- 创建数据库
CREATE DATABASE IF NOT EXISTS msim_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE msim_platform;

-- 1. 用户表 (users)
CREATE TABLE users (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('client', 'engineer', 'admin')),
    phone VARCHAR(20),
    avatar_url TEXT,
    bio TEXT,
    organization VARCHAR(100),
    experience_years INT DEFAULT 0,
    specializations JSON,
    verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    INDEX idx_users_email (email),
    INDEX idx_users_username (username),
    INDEX idx_users_role (role),
    INDEX idx_users_verified (verified)
);

-- 2. 项目/任务表 (projects)
CREATE TABLE projects (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    client_id CHAR(36) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('MD', 'DOCKING', 'QM', 'ANALYSIS', 'VISUALIZATION')),
    difficulty_level INT NOT NULL CHECK (difficulty_level BETWEEN 1 AND 5),
    estimated_duration INT NOT NULL,
    budget_min DECIMAL(10,2) NOT NULL,
    budget_max DECIMAL(10,2) NOT NULL,
    deadline TIMESTAMP NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'assigned', 'in_progress', 'completed', 'cancelled')),
    required_files JSON,
    deliverables JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    assigned_engineer_id CHAR(36) NULL,
    INDEX idx_projects_status (status),
    INDEX idx_projects_category (category),
    INDEX idx_projects_client_id (client_id),
    INDEX idx_projects_assigned_engineer_id (assigned_engineer_id),
    INDEX idx_projects_difficulty_level (difficulty_level),
    INDEX idx_projects_created_at (created_at),
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_engineer_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 3. 里程碑表 (milestones)
CREATE TABLE milestones (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    project_id CHAR(36) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    order_index INT NOT NULL,
    percentage DECIMAL(5,2) NOT NULL CHECK (percentage BETWEEN 0 AND 100),
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'submitted', 'approved', 'paid')),
    due_date TIMESTAMP NULL,
    deliverables JSON,
    approval_date TIMESTAMP NULL,
    payment_date TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_milestones_project_id (project_id),
    INDEX idx_milestones_status (status),
    INDEX idx_milestones_order (project_id, order_index),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- 4. 项目申请表 (project_applications)
CREATE TABLE project_applications (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    project_id CHAR(36) NOT NULL,
    engineer_id CHAR(36) NOT NULL,
    proposal TEXT NOT NULL,
    timeline INT NOT NULL,
    proposed_budget DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP NULL,
    UNIQUE KEY unique_application (project_id, engineer_id),
    INDEX idx_project_applications_project_id (project_id),
    INDEX idx_project_applications_engineer_id (engineer_id),
    INDEX idx_project_applications_status (status),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (engineer_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. 消息表 (messages)
CREATE TABLE messages (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    project_id CHAR(36) NOT NULL,
    sender_id CHAR(36) NOT NULL,
    content TEXT NOT NULL,
    message_type VARCHAR(20) NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'file', 'system')),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_messages_project_id (project_id),
    INDEX idx_messages_sender_id (sender_id),
    INDEX idx_messages_created_at (created_at),
    INDEX idx_messages_is_read (is_read),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 6. 评价表 (reviews)
CREATE TABLE reviews (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    project_id CHAR(36) NOT NULL,
    reviewer_id CHAR(36) NOT NULL,
    reviewee_id CHAR(36) NOT NULL,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    review_type VARCHAR(30) NOT NULL CHECK (review_type IN ('client_to_engineer', 'engineer_to_client')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_review (project_id, reviewer_id, review_type),
    INDEX idx_reviews_project_id (project_id),
    INDEX idx_reviews_reviewer_id (reviewer_id),
    INDEX idx_reviews_reviewee_id (reviewee_id),
    INDEX idx_reviews_rating (rating),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewee_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 7. 通知表 (notifications)
CREATE TABLE notifications (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    user_id CHAR(36) NOT NULL,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    type VARCHAR(30) NOT NULL CHECK (type IN ('project', 'milestone', 'payment', 'message', 'system')),
    is_read BOOLEAN DEFAULT FALSE,
    action_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notifications_user_id (user_id),
    INDEX idx_notifications_is_read (is_read),
    INDEX idx_notifications_created_at (created_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. 支付表 (payments) - 虚拟支付系统
CREATE TABLE payments (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    project_id CHAR(36) NOT NULL,
    milestone_id CHAR(36) NOT NULL,
    client_id CHAR(36) NOT NULL,
    engineer_id CHAR(36) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
    payment_method VARCHAR(50) DEFAULT 'virtual_wallet',
    transaction_id VARCHAR(100) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    INDEX idx_payments_project_id (project_id),
    INDEX idx_payments_milestone_id (milestone_id),
    INDEX idx_payments_client_id (client_id),
    INDEX idx_payments_engineer_id (engineer_id),
    INDEX idx_payments_status (status),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE CASCADE,
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (engineer_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 9. 项目文件表 (project_files)
CREATE TABLE project_files (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    project_id CHAR(36) NOT NULL,
    uploader_id CHAR(36) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_size INT NOT NULL,
    file_type VARCHAR(50),
    milestone_id CHAR(36) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_project_files_project_id (project_id),
    INDEX idx_project_files_uploader_id (uploader_id),
    INDEX idx_project_files_milestone_id (milestone_id),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (uploader_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE SET NULL
);

-- 10. 管理员日志表 (admin_logs)
CREATE TABLE admin_logs (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    admin_id CHAR(36) NOT NULL,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id CHAR(36),
    details JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_admin_logs_admin_id (admin_id),
    INDEX idx_admin_logs_created_at (created_at),
    FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 插入测试用户数据
INSERT INTO users (email, username, full_name, password_hash, role, verified) VALUES
('admin@platform.com', 'admin', 'Platform Administrator', '$2b$10$YourHashedPasswordHere', 'admin', true);

INSERT INTO users (email, username, full_name, password_hash, role, organization, specializations, verified) VALUES
('client1@university.edu', 'researcher_wang', '王研究员', '$2b$10$YourHashedPasswordHere', 'client', '清华大学', '["蛋白动力学", "药物设计"]', true),
('client2@pharma.com', 'pharma_manager', '李经理', '$2b$10$YourHashedPasswordHere', 'client', '华润医药', '["分子对接", "ADMET预测"]', true);

INSERT INTO users (email, username, full_name, password_hash, role, organization, experience_years, specializations, verified) VALUES
('engineer1@molsim.com', 'md_expert', '张博士', '$2b$10$YourHashedPasswordHere', 'engineer', '分子模拟实验室', 5, '["MD模拟", "GROMACS", "AMBER"]', true),
('engineer2@docking.com', 'dock_master', '刘工程师', '$2b$10$YourHashedPasswordHere', 'engineer', '药物设计公司', 3, '["分子对接", "AutoDock", "Screening"]', true);