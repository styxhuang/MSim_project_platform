-- 14天自动支付检查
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

    // 查找所有已提交超过14天但未支付的里程碑
    const fourteenDaysAgo = new Date()
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14)

    const { data: expiredMilestones, error: selectError } = await supabaseClient
      .from('milestones')
      .select(`
        id,
        project_id,
        title,
        amount,
        status,
        approved_at,
        deliverables,
        projects (
          id,
          client_id,
          assigned_engineer_id,
          title,
          users_client:client_id (
            id,
            username,
            full_name,
            email
          ),
          users_engineer:assigned_engineer_id (
            id,
            username,
            full_name,
            email
          )
        )
      `)
      .eq('status', 'approved')
      .gte('approved_at', fourteenDaysAgo.toISOString())

    if (selectError) {
      throw new Error(`查询过期里程碑失败: ${selectError.message}`)
    }

    const results = []

    for (const milestone of expiredMilestones) {
      try {
        // 检查是否已经存在支付记录
        const { data: existingPayment } = await supabaseClient
          .from('payments')
          .select('id')
          .eq('milestone_id', milestone.id)
          .eq('status', 'completed')
          .single()

        if (existingPayment) {
          results.push({
            milestone_id: milestone.id,
            status: 'already_paid'
          })
          continue
        }

        // 创建虚拟支付记录
        const { data: payment, error: paymentError } = await supabaseClient
          .from('payments')
          .insert({
            project_id: milestone.project_id,
            milestone_id: milestone.id,
            client_id: milestone.projects.client_id,
            engineer_id: milestone.projects.assigned_engineer_id,
            amount: milestone.amount,
            status: 'completed',
            payment_method: 'auto_payment_after_14_days',
            completed_at: new Date().toISOString()
          })
          .select()
          .single()

        if (paymentError) {
          throw new Error(`创建支付记录失败: ${paymentError.message}`)
        }

        // 更新里程碑状态为已支付
        const { error: updateError } = await supabaseClient
          .from('milestones')
          .update({
            status: 'paid',
            payment_date: new Date().toISOString()
          })
          .eq('id', milestone.id)

        if (updateError) {
          throw new Error(`更新里程碑状态失败: ${updateError.message}`)
        }

        // 发送通知给客户
        await supabaseClient
          .from('notifications')
          .insert({
            user_id: milestone.projects.client_id,
            title: '自动支付完成',
            content: `里程碑"${milestone.title}"已自动完成支付，支付金额: ¥${milestone.amount}`,
            type: 'payment',
            action_url: `/projects/${milestone.project_id}`
          })

        // 发送通知给工程师
        await supabaseClient
          .from('notifications')
          .insert({
            user_id: milestone.projects.assigned_engineer_id,
            title: '里程碑收入已到账',
            content: `里程碑"${milestone.title}"收入¥${milestone.amount}已自动到账`,
            type: 'payment',
            action_url: `/projects/${milestone.project_id}`
          })

        results.push({
          milestone_id: milestone.id,
          milestone_title: milestone.title,
          amount: milestone.amount,
          status: 'auto_paid',
          payment_id: payment.id
        })

      } catch (err) {
        console.error(`处理里程碑 ${milestone.id} 时出错:`, err)
        results.push({
          milestone_id: milestone.id,
          status: 'error',
          error: err.message
        })
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: '自动支付检查完成',
        processed_count: results.length,
        results 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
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