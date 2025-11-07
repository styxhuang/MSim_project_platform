-- 修复RLS权限问题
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

    // 获取当前认证用户
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: '用户未认证' }),
        { 
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // 检查用户是否存在于users表中
    const { data: existingUser, error: selectError } = await supabaseClient
      .from('users')
      .select('id, auth_user_id, email')
      .eq('auth_user_id', user.id)
      .single()

    if (selectError && selectError.code !== 'PGRST116') {
      throw new Error(`查询用户失败: ${selectError.message}`)
    }

    if (!existingUser) {
      // 如果没有找到用户，尝试通过email查找并更新
      const { data: userByEmail } = await supabaseClient
        .from('users')
        .select('id, email')
        .eq('email', user.email)
        .single()

      if (userByEmail) {
        // 更新现有用户的auth_user_id
        const { error: updateError } = await supabaseClient
          .from('users')
          .update({ auth_user_id: user.id })
          .eq('id', userByEmail.id)

        if (updateError) {
          throw new Error(`更新用户auth_user_id失败: ${updateError.message}`)
        }
      } else {
        // 创建新用户记录
        const { error: insertError } = await supabaseClient
          .from('users')
          .insert({
            email: user.email,
            auth_user_id: user.id,
            username: user.email.split('@')[0],
            full_name: user.user_metadata?.full_name || user.email.split('@')[0],
            role: 'client',
            verified: true
          })

        if (insertError) {
          throw new Error(`创建用户记录失败: ${insertError.message}`)
        }
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: '用户认证信息已同步',
        user_id: user.id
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