-- Migration: create_views_and_sample_data
-- Created at: 1762504141


-- 创建视图：用户统计信息
CREATE VIEW user_stats AS
SELECT 
    u.id,
    u.username,
    u.full_name,
    u.role,
    u.verified,
    COUNT(DISTINCT CASE WHEN u.role = 'client' THEN p1.id WHEN u.role = 'engineer' THEN p2.id END) as total_projects,
    COUNT(DISTINCT CASE WHEN (u.role = 'client' AND p1.status = 'completed') OR (u.role = 'engineer' AND p2.status = 'completed') THEN COALESCE(p1.id, p2.id) END) as completed_projects,
    COALESCE(AVG(r.rating), 0) as avg_rating,
    COUNT(DISTINCT r.id) as total_reviews
FROM users u
LEFT JOIN projects p1 ON u.role = 'client' AND p1.client_id = u.id
LEFT JOIN projects p2 ON u.role = 'engineer' AND p2.assigned_engineer_id = u.id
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
    COUNT(DISTINCT m.id) as milestone_count,
    COUNT(DISTINCT ap.id) as application_count
FROM projects p
LEFT JOIN users c ON p.client_id = c.id
LEFT JOIN users e ON p.assigned_engineer_id = e.id
LEFT JOIN milestones m ON p.id = m.project_id
LEFT JOIN project_applications ap ON p.id = ap.project_id
GROUP BY p.id, p.title, p.category, p.difficulty_level, p.status, p.budget_min, p.budget_max, p.created_at, c.username, e.username;

-- 插入示例数据
-- 管理员用户
INSERT INTO users (email, username, full_name, role, verified) VALUES
('admin@platform.com', 'admin', '平台管理员', 'admin', true);

-- 示例客户
INSERT INTO users (email, username, full_name, role, organization, specializations, verified) VALUES
('client1@university.edu', 'researcher_wang', '王研究员', 'client', '清华大学', ARRAY['蛋白动力学', '药物设计'], true),
('client2@pharma.com', 'pharma_manager', '李经理', 'client', '华润医药', ARRAY['分子对接', 'ADMET预测'], true);

-- 示例工程师
INSERT INTO users (email, username, full_name, role, organization, experience_years, specializations, verified) VALUES
('engineer1@molsim.com', 'md_expert', '张博士', 'engineer', '分子模拟实验室', 5, ARRAY['MD模拟', 'GROMACS', 'AMBER'], true),
('engineer2@docking.com', 'dock_master', '刘工程师', 'engineer', '药物设计公司', 3, ARRAY['分子对接', 'AutoDock', 'Screening'], true);
;