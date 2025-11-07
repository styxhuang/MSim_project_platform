-- 分子模拟项目接单平台 - 更新后的数据库DDL脚本
-- 创建时间: 2025-11-07
-- 数据库: PostgreSQL (Supabase)
-- 更新内容: 修复auth_user_id字段，添加里程碑审批相关字段

-- 启用必要的扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. 用户表 (users) - 添加auth_user_id字段
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. 里程碑表 (milestones) - 添加审批相关字段
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) DEFAULT 'pending_approval' CHECK (approval_status IN ('pending_approval', 'approved', 'rejected'));
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id) ON DELETE SET NULL;

-- 3. 项目表 (projects) - 添加项目阶段管理
ALTER TABLE projects ADD COLUMN IF NOT EXISTS current_stage VARCHAR(20) DEFAULT 'project_published' CHECK (current_stage IN ('project_published', 'milestone_pending', 'in_progress', 'awaiting_approval', 'completed'));

-- 4. 创建RLS策略的函数
CREATE OR REPLACE FUNCTION get_current_user_id()
RETURNS UUID
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT auth_user_id FROM users WHERE id = auth.uid();
$$;

-- 删除旧的RLS策略
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Clients can manage own projects" ON projects;
DROP POLICY IF EXISTS "Engineers can view assigned projects" ON projects;
DROP POLICY IF EXISTS "Project milestone access" ON milestones;

-- 重新创建RLS策略

-- 用户表RLS策略
CREATE POLICY "Users can view own profile" ON users FOR SELECT USING (
  auth.uid() = auth_user_id OR 
  auth.uid() IN (SELECT auth_user_id FROM users WHERE role = 'admin')
);

CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (
  auth.uid() = auth_user_id
);

-- 项目表RLS策略
CREATE POLICY "Clients can manage own projects" ON projects FOR ALL USING (
  auth.uid() IN (SELECT auth_user_id FROM users WHERE id = client_id)
);

CREATE POLICY "Engineers can view assigned projects" ON projects FOR SELECT USING (
  auth.uid() IN (SELECT auth_user_id FROM users WHERE id = assigned_engineer_id)
);

-- 工程师可以查看申请的项目
CREATE POLICY "Engineers can view open projects" ON projects FOR SELECT USING (
  status = 'open' OR 
  auth.uid() IN (SELECT auth_user_id FROM users WHERE id = assigned_engineer_id)
);

-- 里程碑表RLS策略 - 根据新业务逻辑
CREATE POLICY "Project milestone access" ON milestones FOR ALL USING (
  EXISTS (
    SELECT 1 FROM projects p 
    WHERE p.id = project_id 
    AND (
      auth.uid() IN (SELECT auth_user_id FROM users WHERE id = p.client_id) OR 
      auth.uid() IN (SELECT auth_user_id FROM users WHERE id = p.assigned_engineer_id)
    )
  )
);

-- 项目申请表RLS策略
CREATE POLICY "Project application access" ON project_applications FOR ALL USING (
  auth.uid() IN (SELECT auth_user_id FROM users WHERE id = engineer_id) OR
  EXISTS (
    SELECT 1 FROM projects p 
    WHERE p.id = project_id 
    AND auth.uid() IN (SELECT auth_user_id FROM users WHERE id = p.client_id)
  )
);

-- 消息表RLS策略
CREATE POLICY "Project message access" ON messages FOR ALL USING (
  EXISTS (
    SELECT 1 FROM projects p 
    WHERE p.id = project_id 
    AND (
      auth.uid() IN (SELECT auth_user_id FROM users WHERE id = p.client_id) OR 
      auth.uid() IN (SELECT auth_user_id FROM users WHERE id = p.assigned_engineer_id)
    )
  )
);

-- 评价表RLS策略
CREATE POLICY "Project review access" ON reviews FOR ALL USING (
  EXISTS (
    SELECT 1 FROM projects p 
    WHERE p.id = project_id 
    AND (
      auth.uid() IN (SELECT auth_user_id FROM users WHERE id = reviewer_id) OR 
      auth.uid() IN (SELECT auth_user_id FROM users WHERE id = reviewee_id) OR
      auth.uid() IN (SELECT auth_user_id FROM users WHERE id = p.client_id) OR 
      auth.uid() IN (SELECT auth_user_id FROM users WHERE id = p.assigned_engineer_id)
    )
  )
);

-- 通知表RLS策略
CREATE POLICY "User notification access" ON notifications FOR ALL USING (
  auth.uid() IN (SELECT auth_user_id FROM users WHERE id = user_id)
);

-- 支付表RLS策略
CREATE POLICY "Payment access" ON payments FOR ALL USING (
  auth.uid() IN (SELECT auth_user_id FROM users WHERE id = client_id) OR
  auth.uid() IN (SELECT auth_user_id FROM users WHERE id = engineer_id)
);

-- 项目文件表RLS策略
CREATE POLICY "Project file access" ON project_files FOR ALL USING (
  EXISTS (
    SELECT 1 FROM projects p 
    WHERE p.id = project_id 
    AND (
      auth.uid() IN (SELECT auth_user_id FROM users WHERE id = p.client_id) OR 
      auth.uid() IN (SELECT auth_user_id FROM users WHERE id = p.assigned_engineer_id)
    )
  )
);

-- 管理员日志表RLS策略
CREATE POLICY "Admin log access" ON admin_logs FOR ALL USING (
  auth.uid() IN (SELECT auth_user_id FROM users WHERE role = 'admin' AND id = admin_id)
);

-- 创建一个Edge Function来处理自动支付
-- 这将在后面的步骤中创建
-- CREATE OR REPLACE FUNCTION auto_payment_check()
-- RETURNS void
-- LANGUAGE plpgsql
-- AS $$
-- BEGIN
--   -- 这里将实现14天自动支付逻辑
-- END;
-- $$;

-- 重新构建视图
DROP VIEW IF EXISTS user_stats;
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

-- 为测试用户同步auth_user_id
-- 这将在Edge Function中处理
-- UPDATE users SET auth_user_id = auth.users.id WHERE email = users.email;