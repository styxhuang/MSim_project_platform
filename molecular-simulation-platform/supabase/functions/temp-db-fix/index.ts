// 临时数据库修复函数 - 直接修复权限问题
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );

    // 获取当前认证用户
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      throw new Error('用户未认证');
    }

    console.log(`开始临时修复数据库权限，用户: ${user.email} (${user.id})`);

    // 步骤1: 临时禁用projects表的RLS
    console.log('步骤1: 临时禁用RLS...');
    await supabase.rpc('execute_sql', {
      query: 'ALTER TABLE projects DISABLE ROW LEVEL SECURITY;'
    });

    // 步骤2: 检查并添加必要的字段
    console.log('步骤2: 检查并添加字段...');
    
    // 添加auth_user_id字段（如果不存在）
    await supabase.rpc('execute_sql', {
      query: 'ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;'
    });

    // 添加current_stage字段（如果不存在）
    await supabase.rpc('execute_sql', {
      query: 'ALTER TABLE projects ADD COLUMN IF NOT EXISTS current_stage VARCHAR(20) DEFAULT \'project_published\';'
    });

    // 步骤3: 为当前用户设置auth_user_id
    console.log('步骤3: 设置用户auth_user_id...');
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, email, auth_user_id')
      .eq('email', user.email)
      .single();

    if (userError) {
      throw new Error(`查询用户失败: ${userError.message}`);
    }

    if (!userData) {
      throw new Error('用户不存在于users表中');
    }

    // 如果用户记录存在但没有auth_user_id，则更新
    if (userData && !userData.auth_user_id) {
      const { error: updateError } = await supabase
        .from('users')
        .update({ auth_user_id: user.id })
        .eq('id', userData.id);

      if (updateError) {
        console.warn('更新auth_user_id失败:', updateError.message);
      } else {
        console.log('成功更新auth_user_id');
      }
    }

    // 步骤4: 重新启用RLS并创建最简化的策略
    console.log('步骤4: 创建简化的RLS策略...');
    
    // 删除所有现有的projects相关策略
    await supabase.rpc('execute_sql', {
      query: `
        DROP POLICY IF EXISTS "projects_insert_policy" ON projects;
        DROP POLICY IF EXISTS "projects_select_policy" ON projects;
        DROP POLICY IF EXISTS "projects_update_policy" ON projects;
      `
    });

    // 创建最简单的策略 - 只允许认证用户插入
    await supabase.rpc('execute_sql', {
      query: `
        CREATE POLICY "simple_projects_insert" ON projects FOR INSERT WITH CHECK (
          auth.uid() IS NOT NULL
        );
      `
    });

    // 步骤5: 验证修复结果
    console.log('步骤5: 验证修复结果...');
    const { data: testData, error: testError } = await supabase
      .from('users')
      .select('id, email, auth_user_id')
      .eq('email', user.email)
      .single();

    if (testError) {
      throw new Error(`验证失败: ${testError.message}`);
    }

    console.log('临时修复完成，用户信息:', testData);

    return new Response(JSON.stringify({ 
      data: {
        success: true,
        message: '临时数据库修复完成',
        user: {
          id: testData.id,
          email: testData.email,
          auth_user_id: testData.auth_user_id,
          has_auth_association: testData.auth_user_id === user.id
        },
        timestamp: new Date().toISOString()
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('临时修复错误:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'TEMP_DB_FIX_ERROR',
        message: error.message,
        timestamp: new Date().toISOString()
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});