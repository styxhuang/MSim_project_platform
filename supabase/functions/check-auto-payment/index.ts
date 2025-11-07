Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Max-Age': '86400',
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase配置缺失');
        }

        // 获取所有已提交但未支付的里程碑
        const milestonesResponse = await fetch(
            `${supabaseUrl}/rest/v1/milestones?status=eq.submitted&select=*`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                }
            }
        );

        if (!milestonesResponse.ok) {
            throw new Error('获取里程碑失败');
        }

        const milestones = await milestonesResponse.json();
        const now = new Date();
        const processedMilestones = [];

        for (const milestone of milestones) {
            if (!milestone.submitted_at) continue;

            const submittedDate = new Date(milestone.submitted_at);
            const daysSinceSubmit = Math.floor((now.getTime() - submittedDate.getTime()) / (1000 * 60 * 60 * 24));

            // 超过14天（含周末）自动支付
            if (daysSinceSubmit >= 14) {
                // 获取项目信息
                const projectResponse = await fetch(
                    `${supabaseUrl}/rest/v1/projects?id=eq.${milestone.project_id}&select=*`,
                    {
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey,
                        }
                    }
                );

                const projects = await projectResponse.json();
                if (!projects || projects.length === 0) continue;

                const project = projects[0];

                // 自动确认里程碑
                const updateMilestoneResponse = await fetch(
                    `${supabaseUrl}/rest/v1/milestones?id=eq.${milestone.id}`,
                    {
                        method: 'PATCH',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            status: 'client_confirmed',
                            approval_date: now.toISOString(),
                        })
                    }
                );

                if (!updateMilestoneResponse.ok) {
                    console.error(`更新里程碑${milestone.id}失败`);
                    continue;
                }

                // 执行支付
                const paymentResponse = await fetch(
                    `${supabaseUrl}/functions/v1/process-milestone-payment`,
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            milestoneId: milestone.id,
                            projectId: project.id,
                            clientId: project.client_id,
                            engineerId: project.assigned_engineer_id,
                            amount: milestone.amount,
                            autoPayment: true,
                        })
                    }
                );

                if (paymentResponse.ok) {
                    // 发送通知给客户和工程师
                    await fetch(`${supabaseUrl}/functions/v1/send-notification`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            userId: project.client_id,
                            title: '里程碑自动支付',
                            content: `里程碑"${milestone.title}"已超过14天未确认，系统已自动完成支付`,
                            type: 'payment',
                            actionUrl: `/projects/${project.id}`,
                        })
                    });

                    await fetch(`${supabaseUrl}/functions/v1/send-notification`, {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            userId: project.assigned_engineer_id,
                            title: '里程碑自动支付完成',
                            content: `里程碑"${milestone.title}"已自动支付，金额：¥${milestone.amount}`,
                            type: 'payment',
                            actionUrl: `/projects/${project.id}`,
                        })
                    });

                    processedMilestones.push({
                        milestoneId: milestone.id,
                        projectId: project.id,
                        amount: milestone.amount,
                        daysSinceSubmit,
                    });
                }
            }
        }

        return new Response(JSON.stringify({
            data: {
                message: '自动支付检查完成',
                processed: processedMilestones.length,
                milestones: processedMilestones,
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('自动支付检查错误:', error);

        return new Response(JSON.stringify({
            error: {
                code: 'AUTO_PAYMENT_CHECK_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
