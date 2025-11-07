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
        const { projectId, milestones } = await req.json();

        if (!projectId || !milestones || !Array.isArray(milestones)) {
            throw new Error('参数错误');
        }

        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase配置缺失');
        }

        // 获取项目信息
        const projectResponse = await fetch(
            `${supabaseUrl}/rest/v1/projects?id=eq.${projectId}&select=*`,
            {
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                }
            }
        );

        const projects = await projectResponse.json();
        if (!projects || projects.length === 0) {
            throw new Error('项目不存在');
        }

        const project = projects[0];

        // 更新里程碑状态为待客户确认
        const milestoneIds = milestones.map(m => m.id);
        const updateResponse = await fetch(
            `${supabaseUrl}/rest/v1/milestones?project_id=eq.${projectId}`,
            {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    status: 'pending',  // 待客户确认
                })
            }
        );

        if (!updateResponse.ok) {
            throw new Error('更新里程碑状态失败');
        }

        // 发送通知给客户
        await fetch(`${supabaseUrl}/functions/v1/send-notification`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                userId: project.client_id,
                title: '工程师已提交里程碑方案',
                content: `工程师已为项目"${project.title}"设置了里程碑方案，请查看并确认`,
                type: 'milestone',
                actionUrl: `/projects/${projectId}`,
            })
        });

        return new Response(JSON.stringify({
            data: {
                message: '里程碑已提交给客户确认',
                projectId,
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('提交里程碑方案错误:', error);

        return new Response(JSON.stringify({
            error: {
                code: 'SUBMIT_MILESTONES_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
