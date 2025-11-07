-- 全面修复RLS权限问题的脚本
-- 解决 "new row violates row-level security policy for table 'projects'" 错误

-- 1. 首先确保所有必要的字段都存在
DO $$ 
BEGIN
    -- 添加auth_user_id字段（如果不存在）
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'users' AND column_name = 'auth_user_id') THEN
        ALTER TABLE users ADD COLUMN auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;

    -- 添加current_stage字段（如果不存在）
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'projects' AND column_name = 'current_stage') THEN
        ALTER TABLE projects ADD COLUMN current_stage VARCHAR(20) DEFAULT 'project_published' 
        CHECK (current_stage IN ('project_published', 'milestone_pending', 'in_progress', 'awaiting_approval', 'completed'));
    END IF;
END $$;

-- 2. 为现有用户设置auth_user_id
-- 如果用户是Supabase Auth用户但users表中没有auth_user_id，则自动建立关联
UPDATE users 
SET auth_user_id = auth.uid()
WHERE auth_user_id IS NULL 
AND EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid() AND email = users.email);

-- 3. 创建或更新获取当前用户ID的函数
CREATE OR REPLACE FUNCTION get_current_user_id()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_auth_id UUID;
BEGIN
    -- 获取当前认证用户ID
    current_auth_id := auth.uid();
    
    IF current_auth_id IS NULL THEN
        RETURN NULL;
    END IF;
    
    -- 查找对应的用户记录
    RETURN (SELECT id FROM users WHERE auth_user_id = current_auth_id);
END;
$$;

-- 4. 创建获取客户端ID的函数
CREATE OR REPLACE FUNCTION get_client_id_from_auth()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_auth_id UUID;
    client_id UUID;
BEGIN
    -- 获取当前认证用户ID
    current_auth_id := auth.uid();
    
    IF current_auth_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;
    
    -- 查找对应的用户记录
    SELECT id INTO client_id 
    FROM users 
    WHERE auth_user_id = current_auth_id;
    
    IF client_id IS NULL THEN
        RAISE EXCEPTION 'User not found in users table';
    END IF;
    
    RETURN client_id;
END;
$$;

-- 5. 清理所有现有的RLS策略
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Users can insert own profile" ON users;
DROP POLICY IF EXISTS "Clients can manage own projects" ON projects;
DROP POLICY IF EXISTS "Engineers can view assigned projects" ON projects;
DROP POLICY IF EXISTS "Engineers can view open projects" ON projects;
DROP POLICY IF EXISTS "Project milestone access" ON milestones;
DROP POLICY IF EXISTS "Project application access" ON project_applications;
DROP POLICY IF EXISTS "Project message access" ON messages;
DROP POLICY IF EXISTS "Project review access" ON reviews;
DROP POLICY IF EXISTS "User statistics access" ON user_statistics;
DROP POLICY IF EXISTS "Platform statistics access" ON platform_statistics;

-- 6. 重新创建简化的RLS策略

-- users表的RLS策略
CREATE POLICY "users_select_policy" ON users FOR SELECT USING (
    auth.uid() = auth_user_id OR 
    auth.uid() IN (SELECT auth_user_id FROM users WHERE role = 'admin')
);

CREATE POLICY "users_insert_policy" ON users FOR INSERT WITH CHECK (
    auth.uid() = auth_user_id OR 
    auth.uid() IN (SELECT auth_user_id FROM users WHERE role = 'admin')
);

CREATE POLICY "users_update_policy" ON users FOR UPDATE USING (
    auth.uid() = auth_user_id
);

-- projects表的RLS策略 - 使用简化的逻辑
CREATE POLICY "projects_select_policy" ON projects FOR SELECT USING (
    -- 所有认证用户都可以查看
    auth.uid() IS NOT NULL
);

CREATE POLICY "projects_insert_policy" ON projects FOR INSERT WITH CHECK (
    -- 只有客户端可以创建项目
    auth.uid() IN (SELECT auth_user_id FROM users WHERE id = client_id AND role = 'client')
);

CREATE POLICY "projects_update_policy" ON projects FOR UPDATE USING (
    -- 客户可以更新自己的项目
    auth.uid() IN (SELECT auth_user_id FROM users WHERE id = client_id AND role = 'client') OR
    -- 工程师可以更新分配给他们的项目
    auth.uid() IN (SELECT auth_user_id FROM users WHERE id = assigned_engineer_id AND role = 'engineer')
);

-- milestones表的RLS策略
CREATE POLICY "milestones_select_policy" ON milestones FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM projects p 
        WHERE p.id = project_id 
        AND auth.uid() IN (SELECT auth_user_id FROM users WHERE id IN (p.client_id, p.assigned_engineer_id))
    )
);

CREATE POLICY "milestones_insert_policy" ON milestones FOR INSERT WITH CHECK (
    EXISTS (
        SELECT 1 FROM projects p 
        WHERE p.id = project_id 
        AND auth.uid() IN (SELECT auth_user_id FROM users WHERE id IN (p.client_id, p.assigned_engineer_id))
    )
);

CREATE POLICY "milestones_update_policy" ON milestones FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM projects p 
        WHERE p.id = project_id 
        AND auth.uid() IN (SELECT auth_user_id FROM users WHERE id IN (p.client_id, p.assigned_engineer_id))
    )
);

-- 简化其他表的RLS策略
CREATE POLICY "project_applications_all_policy" ON project_applications FOR ALL USING (
    auth.uid() IS NOT NULL
);

CREATE POLICY "messages_all_policy" ON messages FOR ALL USING (
    auth.uid() IS NOT NULL
);

CREATE POLICY "reviews_all_policy" ON reviews FOR ALL USING (
    auth.uid() IS NOT NULL
);

-- 7. 启用RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- 8. 创建测试函数，用于验证RLS设置
CREATE OR REPLACE FUNCTION test_rls_setup()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result TEXT := '';
    current_auth_id UUID;
    user_count INT;
    auth_count INT;
    matched_count INT;
BEGIN
    current_auth_id := auth.uid();
    
    IF current_auth_id IS NULL THEN
        result := 'Error: Not authenticated';
        RETURN result;
    END IF;
    
    -- 检查当前认证用户
    result := 'Current auth user ID: ' || current_auth_id::TEXT || chr(10);
    
    -- 检查users表中的记录
    SELECT COUNT(*) INTO user_count FROM users WHERE id = get_client_id_from_auth();
    result := result || 'Users table count: ' || user_count::TEXT || chr(10);
    
    -- 检查是否有auth_user_id匹配
    SELECT COUNT(*) INTO matched_count 
    FROM users 
    WHERE auth_user_id = current_auth_id;
    result := result || 'Matching auth_user_id records: ' || matched_count::TEXT || chr(10);
    
    IF matched_count = 0 THEN
        result := result || 'WARNING: No users table record matches current auth user!' || chr(10);
    END IF;
    
    RETURN result;
END;
$$;