-- 提交里程碑计划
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
    const { projectId, milestones } = await req.json()

    if (!projectId || !milestones || !Array.isArray(milestones)) {
      return new Response(
        JSON.stringify({ error: '项目ID和里程碑数据是必需的' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // 验证项目是否存在且分配给当前工程师
    const { data: project, error: projectError } = await supabaseClient
      .from('projects')
      .select('id, client_id, assigned_engineer_id, status')
      .eq('id', projectId)
      .single()

    if (projectError || !project) {
      return new Response(
        JSON.stringify({ error: '项目不存在或您没有权限编辑此项目' }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // 获取当前用户ID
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

    // 验证工程师是否有权限
    const { data: currentUser } = await supabaseClient
      .from('users')
      .select('id, auth_user_id')
      .eq('auth_user_id', user.id)
      .single()

    if (!currentUser || currentUser.id !== project.assigned_engineer_id) {
      return new Response(
        JSON.stringify({ error: '您没有权限为这个项目创建里程碑' }),
        { 
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    try {
      // 开始事务
      await supabaseClient.rpc('begin')

      // 删除现有的待审批里程碑（如果有）
      await supabaseClient
        .from('milestones')
        .delete()
        .eq('project_id', projectId)
        .in('approval_status', ['pending_approval', 'rejected'])

      // 插入新的里程碑
      const milestoneData = milestones.map((milestone, index) => ({
        project_id: projectId,
        title: milestone.title,
        description: milestone.description,
        order_index: index + 1,
        percentage: milestone.percentage,
        amount: milestone.amount,
        due_date: milestone.due_date,
        status: 'pending_approval', // 新状态：待客户审批
        approval_status: 'pending_approval', // 新字段：审批状态
      }))

      const { data: newMilestones, error: insertError } = await supabaseClient
        .from('milestones')
        .insert(milestoneData)
        .select()

      if (insertError) {
        throw new Error(`插入里程碑失败: ${insertError.message}`)
      }

      // 更新项目状态为等待里程碑审批
      const { error: updateError } = await supabaseClient
        .from('projects')
        .update({ 
          status: 'assigned',
          current_stage: 'milestone_pending' 
        })
        .eq('id', projectId)

      if (updateError) {
        throw new Error(`更新项目状态失败: ${updateError.message}`)
      }

      // 提交事务
      await supabaseClient.rpc('commit')

      // 发送通知给客户
      await supabaseClient
        .from('notifications')
        .insert({
          user_id: project.client_id,
          title: '工程师已提交里程碑计划',
          content: '工程师已为您的项目提交了详细的里程碑计划，请查看并审批',
          type: 'milestone',
          action_url: `/projects/${projectId}`
        })

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: '里程碑计划已提交给客户审批',
          milestones: newMilestones
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )

    } catch (error) {
      // 回滚事务
      await supabaseClient.rpc('rollback')
      throw error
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