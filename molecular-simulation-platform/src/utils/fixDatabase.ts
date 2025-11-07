// 直接在前端修复数据库权限问题
import { supabase } from '../lib/supabase';

export async function fixDatabasePermissions() {
  try {
    console.log('开始修复数据库权限...');
    
    // 1. 临时禁用RLS
    await supabase.rpc('execute_sql', {
      query: 'ALTER TABLE projects DISABLE ROW LEVEL SECURITY;'
    });

    // 2. 添加必要字段
    await supabase.rpc('execute_sql', {
      query: 'ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;'
    });

    await supabase.rpc('execute_sql', {
      query: 'ALTER TABLE projects ADD COLUMN IF NOT EXISTS current_stage VARCHAR(20) DEFAULT \'project_published\';'
    });

    // 3. 为当前认证用户设置auth_user_id
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: userData } = await supabase
        .from('users')
        .select('id, email, auth_user_id')
        .eq('email', user.email)
        .single();

      if (userData && !userData.auth_user_id) {
        await supabase
          .from('users')
          .update({ auth_user_id: user.id })
          .eq('id', userData.id);
      }
    }

    // 4. 创建简化的RLS策略
    await supabase.rpc('execute_sql', {
      query: `
        DROP POLICY IF EXISTS "simple_projects_insert" ON projects;
        CREATE POLICY "simple_projects_insert" ON projects FOR INSERT WITH CHECK (
          auth.uid() IS NOT NULL
        );
      `
    });

    // 5. 重新启用RLS
    await supabase.rpc('execute_sql', {
      query: 'ALTER TABLE projects ENABLE ROW LEVEL SECURITY;'
    });

    console.log('数据库权限修复完成');
    return true;
  } catch (error) {
    console.error('修复数据库权限失败:', error);
    return false;
  }
}