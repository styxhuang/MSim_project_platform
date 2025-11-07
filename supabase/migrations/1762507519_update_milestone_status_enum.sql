-- Migration: update_milestone_status_enum
-- Created at: 1762507519


-- 更新里程碑状态枚举
ALTER TABLE milestones DROP CONSTRAINT IF EXISTS milestones_status_check;

ALTER TABLE milestones ADD CONSTRAINT milestones_status_check 
CHECK (status IN ('pending', 'engineer_editing', 'client_approved', 'in_progress', 'submitted', 'client_confirmed', 'paid'));

-- 添加自动支付相关字段
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE milestones ADD COLUMN IF NOT EXISTS auto_pay_deadline TIMESTAMP WITH TIME ZONE;
;