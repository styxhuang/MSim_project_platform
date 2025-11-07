// 测试数据库修复函数
import { createClient } from '@supabase/supabase-js';
import { fixDatabasePermissions } from './molecular-simulation-platform/src/utils/fixDatabase';

const supabaseUrl = "https://qifhuufrszonewwndppr.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFpZmh1dWZyc3pvbmV3d25kcHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0ODcxNzAsImV4cCI6MjA3ODA2MzE3MH0.m0ig0qb_XpjYt-xHJbV0HiqBcdF2OR6CRE5X9prDRBE";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testDatabaseFix() {
  try {
    console.log('开始测试数据库修复函数...');
    
    const { data: { user }, error: authError } = await supabase.auth.signInWithPassword({
      email: 'uvjyumcv@minimax.com',
      password: 'kgrfICYmLQ'
    });

    if (authError) {
      console.error('登录失败:', authError);
      return;
    }

    console.log('登录成功:', user.email);

    // 测试数据库修复
    const success = await fixDatabasePermissions();
    console.log('数据库修复结果:', success);

    if (success) {
      console.log('✅ 数据库修复成功');
    } else {
      console.log('❌ 数据库修复失败');
    }

  } catch (error) {
    console.error('测试过程中出错:', error);
  }
}

testDatabaseFix();