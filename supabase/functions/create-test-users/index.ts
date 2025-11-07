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

        const testUsers = [
            {
                email: 'client1@university.edu',
                password: 'password123',
                userData: {
                    username: 'researcher_wang',
                    full_name: '王研究员',
                    role: 'client',
                    organization: '清华大学',
                    specializations: ['蛋白动力学', '药物设计'],
                    verified: true
                }
            },
            {
                email: 'client2@pharma.com',
                password: 'password123',
                userData: {
                    username: 'pharma_manager',
                    full_name: '李经理',
                    role: 'client',
                    organization: '华润医药',
                    specializations: ['分子对接', 'ADMET预测'],
                    verified: true
                }
            },
            {
                email: 'engineer1@molsim.com',
                password: 'password123',
                userData: {
                    username: 'md_expert',
                    full_name: '张博士',
                    role: 'engineer',
                    organization: '分子模拟实验室',
                    experience_years: 5,
                    specializations: ['MD模拟', 'GROMACS', 'AMBER'],
                    verified: true
                }
            },
            {
                email: 'engineer2@docking.com',
                password: 'password123',
                userData: {
                    username: 'dock_master',
                    full_name: '刘工程师',
                    role: 'engineer',
                    organization: '药物设计公司',
                    experience_years: 3,
                    specializations: ['分子对接', 'AutoDock', 'Screening'],
                    verified: true
                }
            },
            {
                email: 'admin@platform.com',
                password: 'admin123',
                userData: {
                    username: 'admin',
                    full_name: '平台管理员',
                    role: 'admin',
                    verified: true
                }
            }
        ];

        const results = [];

        for (const testUser of testUsers) {
            try {
                // 创建Auth用户
                const signUpResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        email: testUser.email,
                        password: testUser.password,
                        email_confirm: true,
                        user_metadata: testUser.userData
                    })
                });

                if (!signUpResponse.ok) {
                    const errorText = await signUpResponse.text();
                    throw new Error(`Auth创建失败: ${errorText}`);
                }

                const authUser = await signUpResponse.json();

                // 更新或创建users表记录
                const upsertResponse = await fetch(`${supabaseUrl}/rest/v1/users`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'resolution=merge-duplicates'
                    },
                    body: JSON.stringify({
                        email: testUser.email,
                        auth_user_id: authUser.id,
                        ...testUser.userData
                    })
                });

                if (!upsertResponse.ok) {
                    const errorText = await upsertResponse.text();
                    throw new Error(`数据库更新失败: ${errorText}`);
                }

                results.push({
                    email: testUser.email,
                    status: 'success',
                    authId: authUser.id
                });
            } catch (error) {
                results.push({
                    email: testUser.email,
                    status: 'error',
                    error: error.message
                });
            }
        }

        return new Response(JSON.stringify({
            data: {
                message: '测试用户创建完成',
                results
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('创建测试用户错误:', error);

        return new Response(JSON.stringify({
            error: {
                code: 'CREATE_TEST_USERS_FAILED',
                message: error.message
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
