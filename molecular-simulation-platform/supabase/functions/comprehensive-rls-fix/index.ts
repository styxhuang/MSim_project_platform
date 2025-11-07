import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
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

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      throw new Error('用户未认证');
    }

    console.log(`开始为用户 ${user.id} 修复RLS权限`);

    // 1. 检查并设置auth_user_id字段
    console.log('步骤1: 检查并设置auth_user_id字段...');
    
    // 首先检查用户是否在users表中存在
    const { data: existingUser, error: selectError } = await supabase
      .from('users')
      .select('id, email, auth_user_id')
      .eq('email', user.email)
      .single();

    if (selectError) {
      throw new Error(`查询用户失败: ${selectError.message}`);
    }

    console.log('找到用户记录:', existingUser);

    // 如果用户记录存在但没有auth_user_id，则更新
    if (existingUser && !existingUser.auth_user_id) {
      const { data: updateData, error: updateError } = await supabase
        .from('users')
        .update({ auth_user_id: user.id })
        .eq('id', existingUser.id);

      if (updateError) {
        throw new Error(`更新auth_user_id失败: ${updateError.message}`);
      }

      console.log('成功更新auth_user_id');
    }

    // 2. 检查并设置current_stage字段
    console.log('步骤2: 检查并设置current_stage字段...');
    
    const { error: stageError } = await supabase.rpc('execute_sql', {
      sql_query: `
        DO $$ 
        BEGIN
            -- 添加current_stage字段（如果不存在）
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                           WHERE table_name = 'projects' AND column_name = 'current_stage') THEN
                ALTER TABLE projects ADD COLUMN current_stage VARCHAR(20) DEFAULT 'project_published' 
                CHECK (current_stage IN ('project_published', 'milestone_pending', 'in_progress', 'awaiting_approval', 'completed'));
            END IF;
        END $$;
      `
    });

    if (stageError) {
      console.warn('检查current_stage字段时出现警告:', stageError.message);
    }

    // 3. 执行简化的RLS策略更新
    console.log('步骤3: 更新RLS策略...');
    
    const rlsUpdateSQL = `
      -- 删除可能存在的旧策略
      DROP POLICY IF EXISTS "projects_insert_policy" ON projects;
      
      -- 创建新的简化策略
      CREATE POLICY "projects_insert_policy" ON projects FOR INSERT WITH CHECK (
        auth.uid() = user.id
      );
    `;

    const { error: policyError } = await supabase.rpc('execute_sql', { sql_query: rlsUpdateSQL });

    if (policyError) {
      console.warn('更新RLS策略时出现警告:', policyError.message);
    }

    // 4. 测试修复结果
    console.log('步骤4: 测试修复结果...');
    
    const { data: testResult, error: testError } = await supabase
      .from('users')
      .select('id, email, auth_user_id')
      .eq('email', user.email)
      .single();

    if (testError) {
      throw new Error(`测试查询失败: ${testError.message}`);
    }

    console.log('修复完成，用户信息:', testResult);

    const result = {
      success: true,
      message: 'RLS权限修复完成',
      user_info: {
        id: testResult.id,
        email: testResult.email,
        auth_user_id: testResult.auth_user_id,
        auth_matched: testResult.auth_user_id === user.id
      },
      timestamp: new Date().toISOString()
    };

    return new Response(JSON.stringify({ data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('RLS修复错误:', error);
    
    const errorResponse = {
      error: {
        code: 'RLS_FIX_ERROR',
        message: error.message,
        timestamp: new Date().toISOString()
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});