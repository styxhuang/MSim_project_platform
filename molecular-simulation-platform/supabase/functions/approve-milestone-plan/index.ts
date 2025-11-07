-- 审批里程碑计划
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // 从请求中获取数据
    const { action, projectId, milestoneId } = await req.json()

    if (!action || !projectId) {
      return new Response(
        JSON.stringify({ error: '操作类型和项目ID是必需的' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    if (action !== 'approve' && action !== 'reject') {
      return new Response(
        JSON.stringify({ error: '操作类型必须是 approve 或 reject' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // 获取当前用户
    const { data: { user } } = await supabaseClient.auth.getUser()
    if (!user) {
      return new Response(
        JSON.stringify({ error: '用户未认证' }),
        { 
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // 获取当前用户ID
    const { data: currentUser } = await supabaseClient
      .from('users')
      .select('id, auth_user_id')
      .eq('auth_user_id', user.id)
      .single()

    if (!currentUser) {
      return new Response(
        JSON.stringify({ error: '用户资料不存在' }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // 验证项目是否存在且属于当前用户
    const { data: project, error: projectError } = await supabaseClient
      .from('projects')
      .select('id, client_id, assigned_engineer_id, status')
      .eq('id', projectId)
      .single()

    if (projectError || !project) {
      return new Response(
        JSON.stringify({ error: '项目不存在' }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // 验证权限：只有客户可以审批里程碑
    if (currentUser.id !== project.client_id) {
      return new Response(
        JSON.stringify({ error: '只有项目发布者可以审批里程碑计划' }),
        { 
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    try {
      if (action === 'approve') {
        // 批准里程碑计划
        const { data: milestones, error: updateError } = await supabaseClient
          .from('milestones')
          .update({ 
            approval_status: 'approved',
            approved_at: new Date().toISOString(),
            approved_by: currentUser.id,
            status: 'pending' // 第一个里程碑设为待开始
          })
          .eq('project_id', projectId)
          .eq('approval_status', 'pending_approval')
          .select()

        if (updateError) {
          throw new Error(`更新里程碑状态失败: ${updateError.message}`)
        }

        if (!milestones || milestones.length === 0) {
          throw new Error('没有找到待审批的里程碑')
        }

        // 更新项目状态
        const { error: projectUpdateError } = await supabaseClient
          .from('projects')
          .update({ 
            status: 'in_progress',
            current_stage: 'in_progress'
          })
          .eq('id', projectId)

        if (projectUpdateError) {
          throw new Error(`更新项目状态失败: ${projectUpdateError.message}`)
        }

        // 发送通知给工程师
        await supabaseClient
          .from('notifications')
          .insert({
            user_id: project.assigned_engineer_id,
            title: '里程碑计划已批准',
            content: '客户已批准您的里程碑计划，项目正式开始执行',
            type: 'milestone',
            action_url: `/projects/${projectId}`
          })

        return new Response(
          JSON.stringify({ 
            success: true, 
            message: '里程碑计划已批准',
            milestones
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )

      } else if (action === 'reject') {
        // 拒绝里程碑计划
        const { data: milestones, error: updateError } = await supabaseClient
          .from('milestones')
          .update({ 
            approval_status: 'rejected'
          })
          .eq('project_id', projectId)
          .eq('approval_status', 'pending_approval')
          .select()

        if (updateError) {
          throw new Error(`更新里程碑状态失败: ${updateError.message}`)
        }

        // 发送通知给工程师
        await supabaseClient
          .from('notifications')
          .insert({
            user_id: project.assigned_engineer_id,
            title: '里程碑计划已拒绝',
            content: '客户拒绝了您的里程碑计划，请重新制定并提交',
            type: 'milestone',
            action_url: `/projects/${projectId}`
          })

        return new Response(
          JSON.stringify({ 
            success: true, 
            message: '里程碑计划已拒绝',
            milestones
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

    } catch (error) {
      return new Response(
        JSON.stringify({ 
          error: error.message,
          success: false 
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})