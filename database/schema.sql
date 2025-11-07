-- 分子模拟项目接单平台 - 数据库DDL脚本
-- 创建时间: 2025-11-07
-- 数据库: PostgreSQL (Supabase)

-- 启用必要的扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. 用户表 (users)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('client', 'engineer', 'admin')),
    phone VARCHAR(20),
    avatar_url TEXT,
    bio TEXT,
    organization VARCHAR(100),
    experience_years INTEGER DEFAULT 0,
    specializations TEXT[] DEFAULT '{}',
    verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE
);

-- 2. 项目/任务表 (projects)
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('MD', 'DOCKING', 'QM', 'ANALYSIS', 'VISUALIZATION')),
    difficulty_level INTEGER NOT NULL CHECK (difficulty_level BETWEEN 1 AND 5),
    estimated_duration INTEGER NOT NULL, -- 预估天数
    budget_min DECIMAL(10,2) NOT NULL,
    budget_max DECIMAL(10,2) NOT NULL,
    deadline TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'assigned', 'in_progress', 'completed', 'cancelled')),
    required_files TEXT[] DEFAULT '{}',
    deliverables TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    assigned_engineer_id UUID REFERENCES users(id) ON DELETE SET NULL
);

-- 3. 里程碑表 (milestones)
CREATE TABLE milestones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    order_index INTEGER NOT NULL,
    percentage DECIMAL(5,2) NOT NULL CHECK (percentage BETWEEN 0 AND 100),
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'submitted', 'approved', 'paid')),
    due_date TIMESTAMP WITH TIME ZONE,
    deliverables TEXT[] DEFAULT '{}',
    approval_date TIMESTAMP WITH TIME ZONE,
    payment_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. 项目申请表 (project_applications)
CREATE TABLE project_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    engineer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    proposal TEXT NOT NULL,
    timeline INTEGER NOT NULL,
    proposed_budget DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    responded_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(project_id, engineer_id) -- 每个工程师只能申请一次
);

-- 5. 消息表 (messages)
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'file', 'system')),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. 评价表 (reviews)
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    review_type VARCHAR(30) NOT NULL CHECK (review_type IN ('client_to_engineer', 'engineer_to_client')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(project_id, reviewer_id, review_type) -- 每个项目每种评价类型只能评价一次
);

-- 7. 通知表 (notifications)
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    type VARCHAR(30) NOT NULL CHECK (type IN ('project', 'milestone', 'payment', 'message', 'system')),
    is_read BOOLEAN DEFAULT FALSE,
    action_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. 支付表 (payments) - 虚拟支付系统
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    milestone_id UUID NOT NULL REFERENCES milestones(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    engineer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
    payment_method VARCHAR(50) DEFAULT 'virtual_wallet',
    transaction_id VARCHAR(100) UNIQUE, -- 虚拟交易ID
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- 9. 项目文件表 (project_files)
CREATE TABLE project_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    uploader_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    file_type VARCHAR(50),
    milestone_id UUID REFERENCES milestones(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. 管理员日志表 (admin_logs)
CREATE TABLE admin_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id UUID,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
-- 用户相关索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_verified ON users(verified);

-- 项目相关索引
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_category ON projects(category);
CREATE INDEX idx_projects_client_id ON projects(client_id);
CREATE INDEX idx_projects_assigned_engineer_id ON projects(assigned_engineer_id);
CREATE INDEX idx_projects_difficulty_level ON projects(difficulty_level);
CREATE INDEX idx_projects_created_at ON projects(created_at);

-- 里程碑相关索引
CREATE INDEX idx_milestones_project_id ON milestones(project_id);
CREATE INDEX idx_milestones_status ON milestones(status);
CREATE INDEX idx_milestones_order ON milestones(project_id, order_index);

-- 申请相关索引
CREATE INDEX idx_project_applications_project_id ON project_applications(project_id);
CREATE INDEX idx_project_applications_engineer_id ON project_applications(engineer_id);
CREATE INDEX idx_project_applications_status ON project_applications(status);

-- 消息相关索引
CREATE INDEX idx_messages_project_id ON messages(project_id);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);
CREATE INDEX idx_messages_is_read ON messages(is_read);

-- 评价相关索引
CREATE INDEX idx_reviews_project_id ON reviews(project_id);
CREATE INDEX idx_reviews_reviewer_id ON reviews(reviewer_id);
CREATE INDEX idx_reviews_reviewee_id ON reviews(reviewee_id);
CREATE INDEX idx_reviews_rating ON reviews(rating);

-- 通知相关索引
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

-- 支付相关索引
CREATE INDEX idx_payments_project_id ON payments(project_id);
CREATE INDEX idx_payments_milestone_id ON payments(milestone_id);
CREATE INDEX idx_payments_client_id ON payments(client_id);
CREATE INDEX idx_payments_engineer_id ON payments(engineer_id);
CREATE INDEX idx_payments_status ON payments(status);

-- 文件相关索引
CREATE INDEX idx_project_files_project_id ON project_files(project_id);
CREATE INDEX idx_project_files_uploader_id ON project_files(uploader_id);
CREATE INDEX idx_project_files_milestone_id ON project_files(milestone_id);

-- 管理员日志索引
CREATE INDEX idx_admin_logs_admin_id ON admin_logs(admin_id);
CREATE INDEX idx_admin_logs_created_at ON admin_logs(created_at);

-- 创建触发器函数：自动更新 updated_at 字段
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为需要的表创建触发器
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_milestones_updated_at BEFORE UPDATE ON milestones FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- 创建视图：用户统计信息
CREATE VIEW user_stats AS
SELECT 
    u.id,
    u.username,
    u.full_name,
    u.role,
    u.verified,
    COUNT(DISTINCT p.id) as total_projects,
    COUNT(DISTINCT CASE WHEN p.status = 'completed' THEN p.id END) as completed_projects,
    COALESCE(AVG(r.rating), 0) as avg_rating,
    COUNT(DISTINCT r.id) as total_reviews
FROM users u
LEFT JOIN projects p ON (u.role = 'client' AND p.client_id = u.id) OR (u.role = 'engineer' AND p.assigned_engineer_id = u.id)
LEFT JOIN reviews r ON r.reviewee_id = u.id
WHERE u.role != 'admin'
GROUP BY u.id, u.username, u.full_name, u.role, u.verified;

-- 创建视图：项目统计
CREATE VIEW project_stats AS
SELECT 
    p.id,
    p.title,
    p.category,
    p.difficulty_level,
    p.status,
    p.budget_min,
    p.budget_max,
    p.created_at,
    c.username as client_name,
    e.username as engineer_name,
    COUNT(m.id) as milestone_count,
    COUNT(DISTINCT ap.id) as application_count
FROM projects p
LEFT JOIN users c ON p.client_id = c.id
LEFT JOIN users e ON p.assigned_engineer_id = e.id
LEFT JOIN milestones m ON p.id = m.project_id
LEFT JOIN project_applications ap ON p.id = ap.project_id
GROUP BY p.id, p.title, p.category, p.difficulty_level, p.status, p.budget_min, p.budget_max, p.created_at, c.username, e.username;

-- 插入示例数据（可选）
-- 管理员用户
INSERT INTO users (email, username, full_name, role, verified) VALUES
('admin@platform.com', 'admin', 'Platform Administrator', 'admin', true);

-- 示例客户
INSERT INTO users (email, username, full_name, role, organization, specializations, verified) VALUES
('client1@university.edu', 'researcher_wang', '王研究员', 'client', '清华大学', ARRAY['蛋白动力学', '药物设计'], true),
('client2@pharma.com', 'pharma_manager', '李经理', 'client', '华润医药', ARRAY['分子对接', 'ADMET预测'], true);

-- 示例工程师
INSERT INTO users (email, username, full_name, role, organization, experience_years, specializations, verified) VALUES
('engineer1@molsim.com', 'md_expert', '张博士', 'engineer', '分子模拟实验室', 5, ARRAY['MD模拟', 'GROMACS', 'AMBER'], true),
('engineer2@docking.com', 'dock_master', '刘工程师', 'engineer', '药物设计公司', 3, ARRAY['分子对接', 'AutoDock', 'Screening'], true);

-- 创建RLS (Row Level Security) 策略
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_files ENABLE ROW LEVEL SECURITY;

-- 用户只能访问自己的数据
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);

-- 客户可以管理自己的项目
CREATE POLICY "Clients can manage own projects" ON projects FOR ALL USING (auth.uid() = client_id);

-- 工程师可以查看分配给自己的项目
CREATE POLICY "Engineers can view assigned projects" ON projects FOR SELECT USING (auth.uid() = assigned_engineer_id);

-- 项目相关数据的访问策略
CREATE POLICY "Project milestone access" ON milestones FOR ALL USING (
    EXISTS (
        SELECT 1 FROM projects p 
        WHERE p.id = project_id 
        AND (p.client_id = auth.uid() OR p.assigned_engineer_id = auth.uid())
    )
);

-- 其他表的RLS策略类似设置...
-- (为了简洁，这里只展示部分关键策略)
