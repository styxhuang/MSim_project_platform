-- 查询所有测试用户的auth_user_id并更新
-- 由于我们无法直接查询auth.users，我们需要通过API或手动操作

-- 临时方案：删除旧的测试用户记录，允许Edge Function重新创建
DELETE FROM users WHERE email IN (
    'client1@university.edu',
    'client2@pharma.com', 
    'engineer1@molsim.com',
    'engineer2@docking.com',
    'admin@platform.com'
);
