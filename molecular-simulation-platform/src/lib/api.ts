// API 客户端配置
const API_BASE_URL = 'http://localhost:3001/api';

// 获取 token
const getToken = () => localStorage.getItem('token');

// API 请求封装
class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const token = getToken();

    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(url, config);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: '请求失败' }));
      const errorMessage = typeof error.error === 'string' ? error.error : '请求失败';
      throw new Error(errorMessage);
    }

    return response.json();
  }

  // GET 请求
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  // POST 请求
  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // PUT 请求
  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // PATCH 请求
  async patch<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // DELETE 请求
  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const api = new ApiClient(API_BASE_URL);

// API 方法
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (userData: any) =>
    api.post('/auth/register', userData),
  getProfile: () =>
    api.get('/auth/profile'),
  updateProfile: (data: any) =>
    api.put('/auth/profile', data),
};

export const projectApi = {
  getProjects: (params?: any) => {
    const searchParams = params
      ? '?' + new URLSearchParams(params).toString()
      : '';
    return api.get(`/projects${searchParams}`);
  },
  getProjectById: (id: string) =>
    api.get(`/projects/${id}`),
  createProject: (data: any) =>
    api.post('/projects', data),
  updateProject: (id: string, data: any) =>
    api.put(`/projects/${id}`, data),
  publishProject: (id: string) =>
    api.post(`/projects/${id}/publish`),
  createMilestone: (data: any) =>
    api.post('/milestones', data),
  applyToProject: (projectId: string, data: any) =>
    api.post(`/projects/${projectId}/apply`, data),
  acceptApplication: (id: string) =>
    api.post(`/projects/applications/${id}/accept`),
};

export const milestoneApi = {
  updateStatus: (id: string, status: string) =>
    api.put(`/milestones/${id}/status`, { status }),
  submit: (id: string, deliverables: any[]) =>
    api.post(`/milestones/${id}/submit`, { deliverables }),
};

export const notificationApi = {
  getNotifications: (params?: any) => {
    const searchParams = params
      ? '?' + new URLSearchParams(params).toString()
      : '';
    return api.get(`/notifications${searchParams}`);
  },
  markAsRead: (id: string) =>
    api.patch(`/notifications/${id}/read`),
  markAllAsRead: () =>
    api.patch('/notifications/read-all'),
  deleteNotification: (id: string) =>
    api.delete(`/notifications/${id}`),
};

export const dashboardApi = {
  getDashboard: () =>
    api.get('/dashboard'),
};

// 类型定义
export type UserRole = 'client' | 'engineer' | 'admin';
export type ProjectStatus = 'draft' | 'open' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
export type ProjectCategory = 'MD' | 'DOCKING' | 'QM' | 'ANALYSIS' | 'VISUALIZATION';
export type MilestoneStatus = 'pending' | 'in_progress' | 'submitted' | 'approved' | 'paid';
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
  client_name?: string;
  client_full_name?: string;
  engineer_name?: string;
  engineer_full_name?: string;
  milestones?: Milestone[];
  applications?: ProjectApplication[];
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
  username?: string;
  full_name?: string;
  organization?: string;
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
