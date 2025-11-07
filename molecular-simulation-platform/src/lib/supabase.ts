import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://qifhuufrszonewwndppr.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFpZmh1dWZyc3pvbmV3d25kcHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0ODcxNzAsImV4cCI6MjA3ODA2MzE3MH0.m0ig0qb_XpjYt-xHJbV0HiqBcdF2OR6CRE5X9prDRBE";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 数据库类型定义
export type UserRole = 'client' | 'engineer' | 'admin';

export type ProjectStatus = 'draft' | 'open' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

export type ProjectCategory = 'MD' | 'DOCKING' | 'QM' | 'ANALYSIS' | 'VISUALIZATION';

export type MilestoneStatus = 'pending' | 'engineer_editing' | 'client_approved' | 'in_progress' | 'submitted' | 'client_confirmed' | 'approved' | 'paid';

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

export type NotificationType = 'project' | 'milestone' | 'payment' | 'message' | 'system';

export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';

export interface User {
  id: string;
  email: string;
  username: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  avatar_url?: string;
  bio?: string;
  organization?: string;
  experience_years?: number;
  specializations?: string[];
  verified: boolean;
  created_at: string;
  updated_at: string;
  last_login?: string;
  auth_user_id?: string;
}

export interface Project {
  id: string;
  client_id: string;
  title: string;
  description: string;
  category: ProjectCategory;
  difficulty_level: number;
  estimated_duration: number;
  budget_min: number;
  budget_max: number;
  deadline?: string;
  status: ProjectStatus;
  required_files?: string[];
  deliverables?: string[];
  created_at: string;
  updated_at: string;
  assigned_engineer_id?: string;
}

export interface Milestone {
  id: string;
  project_id: string;
  title: string;
  description?: string;
  order_index: number;
  percentage: number;
  amount: number;
  status: MilestoneStatus;
  due_date?: string;
  deliverables?: string[];
  approval_date?: string;
  payment_date?: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectApplication {
  id: string;
  project_id: string;
  engineer_id: string;
  proposal: string;
  timeline: number;
  proposed_budget: number;
  status: ApplicationStatus;
  applied_at: string;
  responded_at?: string;
}

export interface Message {
  id: string;
  project_id: string;
  sender_id: string;
  content: string;
  message_type: 'text' | 'file' | 'system';
  is_read: boolean;
  created_at: string;
}

export interface Review {
  id: string;
  project_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment?: string;
  review_type: 'client_to_engineer' | 'engineer_to_client';
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  content: string;
  type: NotificationType;
  is_read: boolean;
  action_url?: string;
  created_at: string;
}

export interface Payment {
  id: string;
  project_id: string;
  milestone_id: string;
  client_id: string;
  engineer_id: string;
  amount: number;
  status: PaymentStatus;
  payment_method: string;
  transaction_id?: string;
  created_at: string;
  completed_at?: string;
}

export interface ProjectFile {
  id: string;
  project_id: string;
  uploader_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  file_type?: string;
  milestone_id?: string;
  created_at: string;
}
