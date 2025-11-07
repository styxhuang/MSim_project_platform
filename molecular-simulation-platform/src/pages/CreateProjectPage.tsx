import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { projectApi, authApi, Project } from '../lib/api';
import toast from 'react-hot-toast';
import { Calendar } from 'lucide-react';

export default function CreateProjectPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'MD' as const,
    difficulty_level: 3,
    estimated_duration: 30,
    budget_min: 10000,
    budget_max: 50000,
    deadline: '',
    required_files: [] as string[],
    deliverables: [] as string[],
  });

  const [newRequiredFile, setNewRequiredFile] = useState('');
  const [newDeliverable, setNewDeliverable] = useState('');

  const addRequiredFile = () => {
    if (newRequiredFile.trim()) {
      setFormData({
        ...formData,
        required_files: [...formData.required_files, newRequiredFile.trim()],
      });
      setNewRequiredFile('');
    }
  };

  const addDeliverable = () => {
    if (newDeliverable.trim()) {
      setFormData({
        ...formData,
        deliverables: [...formData.deliverables, newDeliverable.trim()],
      });
      setNewDeliverable('');
    }
  };

  const handleSubmit = async (e: React.FormEvent, status: 'draft' | 'open') => {
    e.preventDefault();
    setLoading(true);

    try {
      console.log('正在创建项目...');
      toast.loading('正在创建项目...', { id: 'project-create' });

      // 使用 API 客户端创建项目
      const project = await projectApi.createProject({
        client_id: user?.id,
        ...formData,
        status,
        deadline: formData.deadline || null,
      }) as Project;

      console.log('项目创建成功:', project);
      toast.success(status === 'draft' ? '项目已保存为草稿' : '项目已发布', { id: 'project-create' });

      navigate(`/projects/${project.id}`);
    } catch (error: any) {
      console.error('创建项目失败:', error);
      toast.error(error.message || '创建项目失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">发布新项目</h1>

      <form className="space-y-8">
        {/* 基本信息 */}
        <div className="bg-white rounded-lg shadow p-6 space-y-6">
          <h2 className="text-xl font-semibold text-gray-900">基本信息</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              项目标题 *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="简洁明了的项目标题"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              项目描述 *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="详细描述项目需求、目标和技术要求..."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                项目类型 *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="MD">分子动力学模拟 (MD)</option>
                <option value="DOCKING">分子对接 (DOCKING)</option>
                <option value="QM">量子化学计算 (QM)</option>
                <option value="ANALYSIS">数据分析 (ANALYSIS)</option>
                <option value="VISUALIZATION">可视化 (VISUALIZATION)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                难度等级 *
              </label>
              <select
                value={formData.difficulty_level}
                onChange={(e) => setFormData({ ...formData, difficulty_level: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="1">1 - 初级</option>
                <option value="2">2 - 简单</option>
                <option value="3">3 - 中等</option>
                <option value="4">4 - 困难</option>
                <option value="5">5 - 专家</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                预估工期（天）*
              </label>
              <input
                type="number"
                value={formData.estimated_duration}
                onChange={(e) => setFormData({ ...formData, estimated_duration: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="1"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar className="inline w-4 h-4 mr-1" />
                截止日期
              </label>
              <input
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                预算下限（元）*
              </label>
              <input
                type="number"
                value={formData.budget_min}
                onChange={(e) => setFormData({ ...formData, budget_min: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                step="1000"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                预算上限（元）*
              </label>
              <input
                type="number"
                value={formData.budget_max}
                onChange={(e) => setFormData({ ...formData, budget_max: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                step="1000"
                required
              />
            </div>
          </div>
        </div>

        {/* 里程碑说明 */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-2">关于项目里程碑</h3>
          <p className="text-sm text-blue-800">
            项目的里程碑将由接单的工程师在项目开始后设置。工程师会根据项目需求制定详细的里程碑计划，提交给您确认后开始执行。
          </p>
        </div>

        {/* 提交按钮 */}
        <div className="flex space-x-4">
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            disabled={loading}
          >
            取消
          </button>
          <button
            type="button"
            onClick={(e) => handleSubmit(e, 'draft')}
            className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            disabled={loading}
          >
            保存草稿
          </button>
          <button
            type="button"
            onClick={(e) => handleSubmit(e, 'open')}
            className="flex-1 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            disabled={loading}
          >
            {loading ? '发布中...' : '发布项目'}
          </button>
        </div>
      </form>
    </div>
  );
}
