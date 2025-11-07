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

        // 获取所有Auth用户
        const authUsersResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });

        if (!authUsersResponse.ok) {
            throw new Error('获取Auth用户失败');
        }

        const { users: authUsers } = await authUsersResponse.json();

        const emailToAuthId = {};
        for (const authUser of authUsers) {
            emailToAuthId[authUser.email] = authUser.id;
        }

        const testEmails = [
            'client1@university.edu',
            'client2@pharma.com',
            'engineer1@molsim.com',
            'engineer2@docking.com',
            'admin@platform.com'
        ];

        const results = [];

        for (const email of testEmails) {
            const authId = emailToAuthId[email];
            
            if (!authId) {
                results.push({ email, status: 'skipped', reason: 'no auth user' });
                continue;
            }

            // 获取对应的user_metadata
            const authUser = authUsers.find(u => u.email === email);
            const metadata = authUser?.user_metadata || {};

            // 创建或更新users表记录
            const upsertResponse = await fetch(`${supabaseUrl}/rest/v1/users`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify({
                    email,
                    auth_user_id: authId,
                    username: metadata.username || email.split('@')[0],
                    full_name: metadata.full_name || 'User',
                    role: metadata.role || 'client',
                    organization: metadata.organization,
                    experience_years: metadata.experience_years || 0,
                    specializations: metadata.specializations || [],
                    verified: metadata.verified || true
                })
            });

            if (upsertResponse.ok) {
                results.push({ email, status: 'success', authId });
            } else {
                const errorText = await upsertResponse.text();
                results.push({ email, status: 'error', error: errorText });
            }
        }

        return new Response(JSON.stringify({
            data: { message: '同步完成', results }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('同步错误:', error);

        return new Response(JSON.stringify({
            error: {
                code: 'SYNC_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
