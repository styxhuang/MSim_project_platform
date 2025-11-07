-- 同步认证用户到用户表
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

    // 获取所有认证用户
    const { data: authUsers, error: authError } = await supabaseClient.auth.admin.listUsers()
    
    if (authError) {
      throw new Error(`获取认证用户失败: ${authError.message}`)
    }

    const results = []
    
    for (const authUser of authUsers.users) {
      try {
        // 检查用户是否存在于用户表中
        const { data: existingUser, error: selectError } = await supabaseClient
          .from('users')
          .select('id, auth_user_id')
          .eq('email', authUser.email)
          .single()

        if (selectError && selectError.code !== 'PGRST116') {
          console.error(`查询用户 ${authUser.email} 失败:`, selectError)
          continue
        }

        if (existingUser) {
          // 如果auth_user_id为空，更新它
          if (!existingUser.auth_user_id) {
            const { error: updateError } = await supabaseClient
              .from('users')
              .update({ auth_user_id: authUser.id })
              .eq('id', existingUser.id)

            if (updateError) {
              console.error(`更新用户 ${authUser.email} 的auth_user_id失败:`, updateError)
            } else {
              results.push({ email: authUser.email, status: 'updated' })
            }
          } else {
            results.push({ email: authUser.email, status: 'exists' })
          }
        } else {
          // 如果用户不存在，创建一个
          const { error: insertError } = await supabaseClient
            .from('users')
            .insert({
              email: authUser.email,
              auth_user_id: authUser.id,
              username: authUser.email.split('@')[0],
              full_name: authUser.user_metadata?.full_name || authUser.email.split('@')[0],
              role: 'client', // 默认角色
              verified: true
            })

          if (insertError) {
            console.error(`创建用户 ${authUser.email} 失败:`, insertError)
          } else {
            results.push({ email: authUser.email, status: 'created' })
          }
        }
      } catch (err) {
        console.error(`处理用户 ${authUser.email} 时出错:`, err)
        results.push({ email: authUser.email, status: 'error', error: err.message })
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: '用户同步完成',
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