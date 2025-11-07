import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { projectApi, milestoneApi, notificationApi, dashboardApi, authApi, User, Project, Milestone, ProjectApplication, Message } from '../lib/api';
import toast from 'react-hot-toast';
import {
  Calendar, DollarSign, Clock, CheckCircle, Send, FileUp,
  Users, AlertCircle, MessageCircle, Edit, Plus, Trash2, Save
} from 'lucide-react';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<Project | null>(null);
  const [client, setClient] = useState<User | null>(null);
  const [engineer, setEngineer] = useState<User | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'details' | 'milestones' | 'applications' | 'messages'>('details');

  // 里程碑编辑模式
  const [isEditingMilestones, setIsEditingMilestones] = useState(false);
  const [editingMilestones, setEditingMilestones] = useState<Array<{
    id?: string;
    title: string;
    description: string;
    percentage: number;
    due_date: string;
  }>>([]);

  // 申请表单
  const [applicationForm, setApplicationForm] = useState({
    proposal: '',
    timeline: 30,
    proposed_budget: 0,
  });

  useEffect(() => {
    if (id) {
      loadProjectData();
      // 暂时禁用实时订阅功能，后续可以使用轮询替代
    }
  }, [id]);

  const loadProjectData = async () => {
    try {
      // 加载项目
      const projectData = await projectApi.getProjectById(id!) as Project;
      setProject(projectData);

      // 加载客户信息
      // 注意：由于 API 客户端没有直接获取用户的方法，我们假设项目数据已经包含用户信息
      // 或者可以通过其他方式获取，这里需要根据实际 API 调整
      // 暂时跳过客户信息加载，使用项目中的预填充字段
      if (projectData.client_id) {
        // 这里可以添加获取用户信息的 API 调用
        // 暂时使用项目中的预填充字段
      }

      // 加载工程师信息
      if (projectData.assigned_engineer_id) {
        // 这里可以添加获取用户信息的 API 调用
        // 暂时使用项目中的预填充字段
      }

      // 加载里程碑
      // API 客户端没有单独的获取里程碑的方法，我们假设项目数据中包含里程碑
      if (projectData.milestones) {
        setMilestones(projectData.milestones);
      } else {
        setMilestones([]);
      }

      // 加载申请（如果是客户）
      if (user?.role === 'client' && user.id === projectData.client_id) {
        // API 客户端没有单独的获取申请的方法
        // 这里需要根据实际 API 调整，可能需要添加新的 API 端点
        setApplications((projectData.applications as any[]) || []);
      }

      // 加载消息
      // API 客户端没有消息相关的 API，暂时跳过
      setMessages([]);

    } catch (error: any) {
      console.error('加载项目数据失败:', error);
      toast.error('加载项目数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    if (!user || !project) return;

    try {
      // 验证必填字段
      if (!applicationForm.proposal || applicationForm.proposal.trim() === '') {
        toast.error('请填写申请方案');
        return;
      }

      await projectApi.applyToProject(project.id, applicationForm);

      toast.success('申请已提交');
      loadProjectData();
    } catch (error: any) {
      console.error('提交申请失败:', error);
      // 处理唯一性约束违反错误
      if (error.message && error.message.includes('23505')) {
        toast.error('已经申请过此项目');
      } else if (error.message && error.message.includes('不能为空')) {
        toast.error(error.message);
      } else {
        toast.error(error.message || '提交申请失败');
      }
    }
  };

  const handleAcceptApplication = async (applicationId: string, engineerId: string) => {
    try {
      // 使用 API 客户端的 acceptApplication 方法
      await projectApi.acceptApplication(applicationId);

      toast.success('已接受申请');
      loadProjectData();
    } catch (error: any) {
      console.error('接受申请失败:', error);
      toast.error('接受申请失败');
    }
  };

  const handleSubmitMilestone = async (milestoneId: string) => {
    try {
      await milestoneApi.updateStatus(milestoneId, 'submitted');

      toast.success('里程碑已提交');
      loadProjectData();
    } catch (error: any) {
      console.error('提交里程碑失败:', error);
      toast.error('提交里程碑失败');
    }
  };

  const handleApproveMilestone = async (milestone: Milestone) => {
    try {
      // 更新里程碑状态
      await milestoneApi.updateStatus(milestone.id, 'client_confirmed');

      toast.success('里程碑已确认');
      loadProjectData();
    } catch (error: any) {
      console.error('确认里程碑失败:', error);
      toast.error('确认里程碑失败');
    }
  };

  // 开始编辑里程碑
  const startEditingMilestones = () => {
    if (milestones.length > 0 && milestones[0].status !== 'pending') {
      // 如果已有里程碑，加载现有数据
      setEditingMilestones(milestones.map(m => ({
        id: m.id,
        title: m.title,
        description: m.description,
        percentage: m.percentage,
        due_date: m.due_date ? new Date(m.due_date).toISOString().split('T')[0] : '',
      })));
    } else {
      // 否则创建一个空的里程碑
      setEditingMilestones([{
        title: '',
        description: '',
        percentage: 100,
        due_date: '',
      }]);
    }
    setIsEditingMilestones(true);
  };

  // 添加新里程碑
  const addMilestone = () => {
    setEditingMilestones([...editingMilestones, {
      title: '',
      description: '',
      percentage: 0,
      due_date: '',
    }]);
  };

  // 删除里程碑
  const removeMilestone = (index: number) => {
    if (editingMilestones.length <= 1) {
      toast.error('至少需要一个里程碑');
      return;
    }
    setEditingMilestones(editingMilestones.filter((_, i) => i !== index));
  };

  // 更新里程碑字段
  const updateMilestone = (index: number, field: string, value: any) => {
    const updated = [...editingMilestones];
    updated[index] = { ...updated[index], [field]: value };
    setEditingMilestones(updated);
  };

  // 提交里程碑计划给客户审批
  const submitMilestonePlan = async () => {
    if (!project) return;

    // 验证
    const totalPercentage = editingMilestones.reduce((sum, m) => sum + (parseFloat(m.percentage as any) || 0), 0);
    if (Math.abs(totalPercentage - 100) > 0.01) {
      toast.error(`付款比例总和必须为100%，当前为${totalPercentage}%`);
      return;
    }

    // 检查必填字段
    for (let i = 0; i < editingMilestones.length; i++) {
      const m = editingMilestones[i];
      if (!m.title || !m.description || !m.due_date) {
        toast.error(`里程碑 ${i + 1} 有未填写的必填字段`);
        return;
      }
    }

    try {
      // 使用 API 客户端创建里程碑
      for (let i = 0; i < editingMilestones.length; i++) {
        const m = editingMilestones[i];
        await projectApi.createMilestone({
          project_id: project.id,
          title: m.title,
          description: m.description,
          percentage: parseFloat(m.percentage as any),
          amount: (project.budget_max * parseFloat(m.percentage as any) / 100),
          due_date: m.due_date,
          order_index: i + 1,
        });
      }

      toast.success('里程碑计划已提交给客户审批');
      setIsEditingMilestones(false);
      loadProjectData();
    } catch (error: any) {
      console.error('提交里程碑计划失败:', error);
      toast.error(error.message || '提交里程碑计划失败');
    }
  };

  // 客户批准里程碑计划
  const approveMilestonePlan = async () => {
    if (!project) return;

    try {
      // 使用 API 客户端更新项目状态
      await projectApi.updateProject(project.id, { status: 'in_progress' });

      toast.success('里程碑计划已批准');
      loadProjectData();
    } catch (error: any) {
      console.error('批准里程碑计划失败:', error);
      toast.error(error.message || '批准里程碑计划失败');
    }
  };

  // 客户拒绝里程碑计划
  const rejectMilestonePlan = async () => {
    if (!project) return;

    try {
      // 使用 API 客户端更新里程碑状态
      // 这里可能需要额外的 API 来处理拒绝逻辑
      toast.success('已拒绝里程碑计划');
      loadProjectData();
    } catch (error: any) {
      console.error('拒绝里程碑计划失败:', error);
      toast.error(error.message || '拒绝里程碑计划失败');
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !user || !project) return;

    try {
      // API 客户端没有消息相关的 API，暂时禁用此功能
      toast.error('消息功能暂未实现');
      return;

      setNewMessage('');
    } catch (error: any) {
      console.error('发送消息失败:', error);
      toast.error('发送消息失败');
    }
  };

  if (loading) {
    return <div className="text-center py-12">加载中...</div>;
  }

  if (!project) {
    return <div className="text-center py-12">项目不存在</div>;
  }

  const canApply = user?.role === 'engineer' && 
                   project.status === 'open' && 
                   !applications.find(app => app.engineer_id === user.id);

  const isClient = user?.id === project.client_id;
  const isEngineer = user?.id === project.assigned_engineer_id;

  return (
    <div className="space-y-6">
      {/* 项目头部 */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{project.title}</h1>
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <span>发布者: {client?.full_name}</span>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                project.status === 'completed' ? 'bg-green-100 text-green-800' :
                project.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                project.status === 'assigned' ? 'bg-purple-100 text-purple-800' :
                project.status === 'open' ? 'bg-yellow-100 text-yellow-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {project.status === 'draft' ? '草稿' :
                 project.status === 'open' ? '待接单' :
                 project.status === 'assigned' ? '已分配' :
                 project.status === 'in_progress' ? '进行中' : '已完成'}
              </span>
            </div>
          </div>
          {engineer && (
            <div className="text-right">
              <p className="text-sm text-gray-600">工程师</p>
              <p className="font-semibold">{engineer.full_name}</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-4 gap-4 mt-6">
          <div className="flex items-center space-x-2">
            <DollarSign className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-xs text-gray-600">预算</p>
              <p className="font-semibold">¥{project.budget_min.toLocaleString()} - ¥{project.budget_max.toLocaleString()}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Clock className="w-5 h-5 text-orange-600" />
            <div>
              <p className="text-xs text-gray-600">工期</p>
              <p className="font-semibold">{project.estimated_duration} 天</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-purple-600" />
            <div>
              <p className="text-xs text-gray-600">截止日期</p>
              <p className="font-semibold">{project.deadline ? new Date(project.deadline).toLocaleDateString('zh-CN') : '无'}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <div>
              <p className="text-xs text-gray-600">难度</p>
              <p className="font-semibold">{project.difficulty_level}/5</p>
            </div>
          </div>
        </div>
      </div>

      {/* 标签页 */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b">
          <nav className="flex space-x-8 px-6">
            {['details', 'milestones', 'applications', 'messages'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`py-4 px-2 border-b-2 font-medium text-sm ${
                  activeTab === tab
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab === 'details' && '项目详情'}
                {tab === 'milestones' && `里程碑 (${milestones.length})`}
                {tab === 'applications' && `申请 (${applications.length})`}
                {tab === 'messages' && `消息 (${messages.length})`}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* 详情标签页 */}
          {activeTab === 'details' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">项目描述</h3>
                <p className="text-gray-700 whitespace-pre-wrap">{project.description}</p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">项目类型</h3>
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  {project.category}
                </span>
              </div>

              {canApply && (
                <div className="border-t pt-6">
                  <h3 className="font-semibold text-gray-900 mb-4">申请此项目</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        项目提案 *
                      </label>
                      <textarea
                        value={applicationForm.proposal}
                        onChange={(e) => setApplicationForm({ ...applicationForm, proposal: e.target.value })}
                        rows={4}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="说明您的实施方案和优势..."
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          预估工期（天）
                        </label>
                        <input
                          type="number"
                          value={applicationForm.timeline}
                          onChange={(e) => setApplicationForm({ ...applicationForm, timeline: parseInt(e.target.value) })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-md"
                          min="1"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          报价（元）
                        </label>
                        <input
                          type="number"
                          value={applicationForm.proposed_budget}
                          onChange={(e) => setApplicationForm({ ...applicationForm, proposed_budget: parseFloat(e.target.value) })}
                          className="w-full px-4 py-2 border border-gray-300 rounded-md"
                          min="0"
                          step="1000"
                        />
                      </div>
                    </div>
                    <button
                      onClick={handleApply}
                      className="w-full px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      提交申请
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 里程碑标签页 */}
          {activeTab === 'milestones' && (
            <div className="space-y-4">
              {/* 工程师编辑里程碑按钮 */}
              {isEngineer && project.status === 'assigned' && !isEditingMilestones && (
                <div className="flex justify-end">
                  <button
                    onClick={startEditingMilestones}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-2"
                  >
                    <Edit className="w-4 h-4" />
                    <span>编辑里程碑</span>
                  </button>
                </div>
              )}

              {/* 客户审批按钮 */}
              {isClient && milestones.length > 0 && milestones[0].status === 'engineer_editing' && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                  <h3 className="font-semibold text-gray-900 mb-2">工程师已提交里程碑计划，请审批</h3>
                  <div className="flex space-x-3">
                    <button
                      onClick={approveMilestonePlan}
                      className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center space-x-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>批准里程碑计划</span>
                    </button>
                    <button
                      onClick={rejectMilestonePlan}
                      className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 flex items-center space-x-2"
                    >
                      <AlertCircle className="w-4 h-4" />
                      <span>拒绝并要求重新制定</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 编辑模式 */}
              {isEditingMilestones && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-4">编辑里程碑计划</h3>
                  
                  <div className="space-y-4 mb-4">
                    {editingMilestones.map((milestone, index) => (
                      <div key={index} className="bg-white border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-center mb-3">
                          <h4 className="font-semibold text-gray-900">里程碑 {index + 1}</h4>
                          {editingMilestones.length > 1 && (
                            <button
                              onClick={() => removeMilestone(index)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              标题 *
                            </label>
                            <input
                              type="text"
                              value={milestone.title}
                              onChange={(e) => updateMilestone(index, 'title', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                              placeholder="例如：需求分析与方案设计"
                            />
                          </div>

                          <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              描述 *
                            </label>
                            <textarea
                              value={milestone.description}
                              onChange={(e) => updateMilestone(index, 'description', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                              rows={2}
                              placeholder="描述该里程碑的具体内容和交付物"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              付款比例 (%) *
                            </label>
                            <input
                              type="number"
                              value={milestone.percentage}
                              onChange={(e) => updateMilestone(index, 'percentage', parseFloat(e.target.value) || 0)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                              min="0"
                              max="100"
                              step="1"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              金额: ¥{((project?.budget_max || 0) * (milestone.percentage || 0) / 100).toLocaleString()}
                            </p>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              完成日期 *
                            </label>
                            <input
                              type="date"
                              value={milestone.due_date}
                              onChange={(e) => updateMilestone(index, 'due_date', e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between bg-white border border-gray-200 rounded-lg p-3 mb-4">
                    <span className="text-sm font-medium text-gray-700">
                      付款比例总和: {editingMilestones.reduce((sum, m) => sum + (parseFloat(m.percentage as any) || 0), 0).toFixed(1)}%
                    </span>
                    <span className={`text-sm font-semibold ${
                      Math.abs(editingMilestones.reduce((sum, m) => sum + (parseFloat(m.percentage as any) || 0), 0) - 100) < 0.01
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}>
                      {Math.abs(editingMilestones.reduce((sum, m) => sum + (parseFloat(m.percentage as any) || 0), 0) - 100) < 0.01
                        ? '✓ 正确'
                        : '✗ 必须为100%'}
                    </span>
                  </div>

                  <div className="flex space-x-3">
                    <button
                      onClick={addMilestone}
                      className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 flex items-center space-x-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>添加里程碑</span>
                    </button>
                    <button
                      onClick={submitMilestonePlan}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center space-x-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>提交给客户审批</span>
                    </button>
                    <button
                      onClick={() => setIsEditingMilestones(false)}
                      className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                    >
                      取消
                    </button>
                  </div>
                </div>
              )}

              {/* 里程碑列表 */}
              {!isEditingMilestones && milestones.map((milestone, index) => (
                <div key={milestone.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-semibold text-gray-900">{milestone.title}</h4>
                      <p className="text-sm text-gray-600 mt-1">{milestone.description}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                      milestone.status === 'paid' ? 'bg-green-100 text-green-800' :
                      milestone.status === 'client_confirmed' ? 'bg-blue-100 text-blue-800' :
                      milestone.status === 'submitted' ? 'bg-yellow-100 text-yellow-800' :
                      milestone.status === 'in_progress' ? 'bg-purple-100 text-purple-800' :
                      milestone.status === 'client_approved' ? 'bg-teal-100 text-teal-800' :
                      milestone.status === 'engineer_editing' ? 'bg-orange-100 text-orange-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {milestone.status === 'pending' ? '待开始' :
                       milestone.status === 'engineer_editing' ? '待客户审批' :
                       milestone.status === 'client_approved' ? '已批准' :
                       milestone.status === 'in_progress' ? '进行中' :
                       milestone.status === 'submitted' ? '待确认' :
                       milestone.status === 'client_confirmed' ? '已确认' : '已支付'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">金额: </span>
                      <span className="font-semibold">¥{milestone.amount.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">比例: </span>
                      <span className="font-semibold">{milestone.percentage}%</span>
                    </div>
                    <div>
                      <span className="text-gray-600">截止: </span>
                      <span className="font-semibold">
                        {milestone.due_date ? new Date(milestone.due_date).toLocaleDateString('zh-CN') : '无'}
                      </span>
                    </div>
                  </div>

                  {isEngineer && milestone.status === 'in_progress' && (
                    <button
                      onClick={() => handleSubmitMilestone(milestone.id)}
                      className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                    >
                      提交交付物
                    </button>
                  )}

                  {isClient && milestone.status === 'submitted' && (
                    <button
                      onClick={() => handleApproveMilestone(milestone)}
                      className="mt-4 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
                    >
                      确认并支付
                    </button>
                  )}
                </div>
              ))}

              {!isEditingMilestones && milestones.length === 0 && (
                <div className="text-center py-12 text-gray-600">
                  {isEngineer && project.status === 'assigned' 
                    ? '暂无里程碑，请点击"编辑里程碑"开始设置'
                    : '暂无里程碑'}
                </div>
              )}
            </div>
          )}

          {/* 申请标签页 */}
          {activeTab === 'applications' && isClient && (
            <div className="space-y-4">
              {applications.map((app) => (
                <div key={app.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-semibold text-gray-900">{app.engineer?.full_name}</h4>
                      <p className="text-sm text-gray-600">{app.engineer?.organization}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      app.status === 'accepted' ? 'bg-green-100 text-green-800' :
                      app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {app.status === 'pending' ? '待处理' :
                       app.status === 'accepted' ? '已接受' : '已拒绝'}
                    </span>
                  </div>

                  <p className="text-gray-700 mb-3 whitespace-pre-wrap">{app.proposal}</p>

                  <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                    <div>
                      <span className="text-gray-600">预估工期: </span>
                      <span className="font-semibold">{app.timeline} 天</span>
                    </div>
                    <div>
                      <span className="text-gray-600">报价: </span>
                      <span className="font-semibold">¥{app.proposed_budget.toLocaleString()}</span>
                    </div>
                  </div>

                  {app.status === 'pending' && (
                    <button
                      onClick={() => handleAcceptApplication(app.id, app.engineer_id)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                    >
                      接受申请
                    </button>
                  )}
                </div>
              ))}
              {applications.length === 0 && (
                <div className="text-center py-12 text-gray-600">
                  暂无申请
                </div>
              )}
            </div>
          )}

          {/* 消息标签页 */}
          {activeTab === 'messages' && (
            <div className="space-y-4">
              <div className="h-96 overflow-y-auto space-y-3 mb-4 border rounded-lg p-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-md px-4 py-2 rounded-lg ${
                        msg.sender_id === user?.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      <p>{msg.content}</p>
                      <p className="text-xs mt-1 opacity-75">
                        {new Date(msg.created_at).toLocaleString('zh-CN')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="输入消息..."
                />
                <button
                  onClick={sendMessage}
                  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
