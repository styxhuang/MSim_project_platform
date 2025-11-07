// 数据库更新工具
import { supabase } from '../lib/supabase';

export async function applyDatabaseUpdates() {
  try {
    console.log('开始数据库更新...');
    
    // 1. 添加auth_user_id字段（如果不存在）
    const { error: fieldError1 } = await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;'
    });
    
    if (fieldError1) {
      console.warn('添加auth_user_id字段警告:', fieldError1);
    }

    // 2. 添加里程碑审批字段
    const { error: fieldError2 } = await supabase.rpc('exec_sql', {
      sql: `ALTER TABLE milestones ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) DEFAULT 'pending_approval';`
    });
    
    if (fieldError2) {
      console.warn('添加approval_status字段警告:', fieldError2);
    }

    const { error: fieldError3 } = await supabase.rpc('exec_sql', {
      sql: `ALTER TABLE milestones ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE;`
    });
    
    if (fieldError3) {
      console.warn('添加approved_at字段警告:', fieldError3);
    }

    const { error: fieldError4 } = await supabase.rpc('exec_sql', {
      sql: `ALTER TABLE milestones ADD COLUMN IF NOT EXISTS approved_by UUID;`
    });
    
    if (fieldError4) {
      console.warn('添加approved_by字段警告:', fieldError4);
    }

    // 3. 添加项目阶段字段
    const { error: fieldError5 } = await supabase.rpc('exec_sql', {
      sql: `ALTER TABLE projects ADD COLUMN IF NOT EXISTS current_stage VARCHAR(20) DEFAULT 'project_published';`
    });
    
    if (fieldError5) {
      console.warn('添加current_stage字段警告:', fieldError5);
    }

    console.log('数据库字段更新完成');
    return true;
  } catch (error) {
    console.error('数据库更新失败:', error);
    return false;
  }
}