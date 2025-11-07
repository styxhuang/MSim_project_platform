-- Migration: configure_rls_policies
-- Created at: 1762504173


-- 启用RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;

-- Users 表策略
CREATE POLICY "Allow public read users" ON users FOR SELECT USING (true);
CREATE POLICY "Allow users insert" ON users FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));
CREATE POLICY "Allow users update own profile" ON users FOR UPDATE USING (auth.uid() = auth_user_id OR auth.role() = 'service_role');

-- Projects 表策略
CREATE POLICY "Allow public read projects" ON projects FOR SELECT USING (true);
CREATE POLICY "Allow clients create projects" ON projects FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));
CREATE POLICY "Allow project owner update" ON projects FOR UPDATE USING (
    EXISTS (SELECT 1 FROM users WHERE users.auth_user_id = auth.uid() AND users.id = projects.client_id)
    OR auth.role() = 'service_role'
);
CREATE POLICY "Allow project owner delete" ON projects FOR DELETE USING (
    EXISTS (SELECT 1 FROM users WHERE users.auth_user_id = auth.uid() AND users.id = projects.client_id)
    OR auth.role() = 'service_role'
);

-- Milestones 表策略
CREATE POLICY "Allow read milestones" ON milestones FOR SELECT USING (true);
CREATE POLICY "Allow create milestones" ON milestones FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));
CREATE POLICY "Allow update milestones" ON milestones FOR UPDATE USING (auth.role() IN ('anon', 'service_role'));

-- Project Applications 表策略
CREATE POLICY "Allow read applications" ON project_applications FOR SELECT USING (true);
CREATE POLICY "Allow create applications" ON project_applications FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));
CREATE POLICY "Allow update applications" ON project_applications FOR UPDATE USING (auth.role() IN ('anon', 'service_role'));

-- Messages 表策略
CREATE POLICY "Allow read messages" ON messages FOR SELECT USING (true);
CREATE POLICY "Allow create messages" ON messages FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));
CREATE POLICY "Allow update messages" ON messages FOR UPDATE USING (auth.role() IN ('anon', 'service_role'));

-- Reviews 表策略
CREATE POLICY "Allow read reviews" ON reviews FOR SELECT USING (true);
CREATE POLICY "Allow create reviews" ON reviews FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));

-- Notifications 表策略
CREATE POLICY "Allow read own notifications" ON notifications FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE users.auth_user_id = auth.uid() AND users.id = notifications.user_id)
    OR auth.role() = 'service_role'
);
CREATE POLICY "Allow create notifications" ON notifications FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));
CREATE POLICY "Allow update own notifications" ON notifications FOR UPDATE USING (
    EXISTS (SELECT 1 FROM users WHERE users.auth_user_id = auth.uid() AND users.id = notifications.user_id)
    OR auth.role() = 'service_role'
);

-- Payments 表策略
CREATE POLICY "Allow read payments" ON payments FOR SELECT USING (true);
CREATE POLICY "Allow create payments" ON payments FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));
CREATE POLICY "Allow update payments" ON payments FOR UPDATE USING (auth.role() IN ('anon', 'service_role'));

-- Project Files 表策略
CREATE POLICY "Allow read project files" ON project_files FOR SELECT USING (true);
CREATE POLICY "Allow create project files" ON project_files FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));
CREATE POLICY "Allow delete project files" ON project_files FOR DELETE USING (auth.role() IN ('anon', 'service_role'));

-- Admin Logs 表策略
CREATE POLICY "Allow admin read logs" ON admin_logs FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE users.auth_user_id = auth.uid() AND users.role = 'admin')
    OR auth.role() = 'service_role'
);
CREATE POLICY "Allow create admin logs" ON admin_logs FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));
;