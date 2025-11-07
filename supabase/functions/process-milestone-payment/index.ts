Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { milestoneId, projectId, clientId, engineerId, amount } = await req.json();

        if (!milestoneId || !projectId || !clientId || !engineerId || !amount) {
            throw new Error('所有参数都是必需的');
        }

        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase配置缺失');
        }

        // 生成虚拟交易ID
        const transactionId = `TXN${Date.now()}${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

        // 创建支付记录
        const paymentResponse = await fetch(`${supabaseUrl}/rest/v1/payments`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                project_id: projectId,
                milestone_id: milestoneId,
                client_id: clientId,
                engineer_id: engineerId,
                amount: amount,
                status: 'completed',
                payment_method: 'virtual_wallet',
                transaction_id: transactionId,
                completed_at: new Date().toISOString()
            })
        });

        if (!paymentResponse.ok) {
            const errorText = await paymentResponse.text();
            throw new Error(`支付记录创建失败: ${errorText}`);
        }

        const paymentData = await paymentResponse.json();

        // 更新里程碑状态为已支付
        const updateMilestoneResponse = await fetch(`${supabaseUrl}/rest/v1/milestones?id=eq.${milestoneId}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                status: 'paid',
                payment_date: new Date().toISOString()
            })
        });

        if (!updateMilestoneResponse.ok) {
            const errorText = await updateMilestoneResponse.text();
            throw new Error(`里程碑更新失败: ${errorText}`);
        }

        // 发送通知给工程师
        await fetch(`${supabaseUrl}/functions/v1/send-notification`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userId: engineerId,
                title: '里程碑付款完成',
                content: `您已收到项目里程碑的付款，金额：¥${amount}`,
                type: 'payment',
                actionUrl: `/projects/${projectId}`
            })
        });

        return new Response(JSON.stringify({
            data: {
                payment: paymentData[0],
                transactionId: transactionId
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('支付处理错误:', error);

        const errorResponse = {
            error: {
                code: 'PAYMENT_PROCESSING_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
