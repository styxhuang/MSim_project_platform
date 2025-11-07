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
        const { fileData, fileName, projectId, milestoneId, userId } = await req.json();

        if (!fileData || !fileName || !projectId || !userId) {
            throw new Error('文件数据、文件名、项目ID和用户ID是必需的');
        }

        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');

        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase配置缺失');
        }

        // 提取base64数据
        const base64Data = fileData.split(',')[1];
        const mimeType = fileData.split(';')[0].split(':')[1];

        // 转换为二进制
        const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));

        // 生成存储路径
        const timestamp = Date.now();
        const storagePath = `${projectId}/${timestamp}-${fileName}`;

        // 上传到Supabase Storage
        const uploadResponse = await fetch(`${supabaseUrl}/storage/v1/object/project-files/${storagePath}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'Content-Type': mimeType,
                'x-upsert': 'true'
            },
            body: binaryData
        });

        if (!uploadResponse.ok) {
            const errorText = await uploadResponse.text();
            throw new Error(`上传失败: ${errorText}`);
        }

        // 获取公共URL
        const publicUrl = `${supabaseUrl}/storage/v1/object/public/project-files/${storagePath}`;

        // 保存文件元数据到数据库
        const insertResponse = await fetch(`${supabaseUrl}/rest/v1/project_files`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                project_id: projectId,
                uploader_id: userId,
                file_name: fileName,
                file_path: publicUrl,
                file_size: binaryData.length,
                file_type: mimeType,
                milestone_id: milestoneId || null
            })
        });

        if (!insertResponse.ok) {
            const errorText = await insertResponse.text();
            throw new Error(`数据库插入失败: ${errorText}`);
        }

        const fileData_result = await insertResponse.json();

        return new Response(JSON.stringify({
            data: {
                publicUrl,
                file: fileData_result[0]
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('文件上传错误:', error);

        const errorResponse = {
            error: {
                code: 'FILE_UPLOAD_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
