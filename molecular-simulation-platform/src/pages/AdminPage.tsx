import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { dashboardApi } from '../lib/api';
import { Users, Briefcase, DollarSign, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalClients: 0,
    totalEngineers: 0,
    totalProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role !== 'admin') {
      navigate('/');
      return;
    }
    loadStats();
  }, [user]);

  const loadStats = async () => {
    try {
      // 使用 dashboard API 获取统计信息
      const dashboardData = await dashboardApi.getDashboard() as any;

      setStats({
        totalUsers: dashboardData.totalUsers || 0,
        totalClients: dashboardData.totalClients || 0,
        totalEngineers: dashboardData.totalEngineers || 0,
        totalProjects: dashboardData.totalProjects || 0,
        activeProjects: dashboardData.activeProjects || 0,
        completedProjects: dashboardData.completedProjects || 0,
        totalRevenue: dashboardData.totalRevenue || 0,
      });
    } catch (error) {
      console.error('加载统计数据失败:', error);
      // 失败时使用默认值
      setStats({
        totalUsers: 0,
        totalClients: 0,
        totalEngineers: 0,
        totalProjects: 0,
        activeProjects: 0,
        completedProjects: 0,
        totalRevenue: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">管理后台</h1>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">总用户数</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalUsers}</p>
              <p className="text-xs text-gray-500 mt-1">
                客户: {stats.totalClients} | 工程师: {stats.totalEngineers}
              </p>
            </div>
            <Users className="w-12 h-12 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">总项目数</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalProjects}</p>
              <p className="text-xs text-gray-500 mt-1">
                进行中: {stats.activeProjects} | 已完成: {stats.completedProjects}
              </p>
            </div>
            <Briefcase className="w-12 h-12 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">平台收入</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                ¥{stats.totalRevenue.toLocaleString()}
              </p>
            </div>
            <DollarSign className="w-12 h-12 text-yellow-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">完成率</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                {stats.totalProjects > 0 
                  ? ((stats.completedProjects / stats.totalProjects) * 100).toFixed(1)
                  : 0}%
              </p>
            </div>
            <TrendingUp className="w-12 h-12 text-purple-600" />
          </div>
        </div>
      </div>

      {/* 快速操作 */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">快速操作</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="px-4 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            用户管理
          </button>
          <button className="px-4 py-3 bg-green-600 text-white rounded-md hover:bg-green-700">
            项目审核
          </button>
          <button className="px-4 py-3 bg-yellow-600 text-white rounded-md hover:bg-yellow-700">
            财务管理
          </button>
          <button className="px-4 py-3 bg-purple-600 text-white rounded-md hover:bg-purple-700">
            系统设置
          </button>
        </div>
      </div>

      {/* 最近活动 */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">最近活动</h2>
        <p className="text-gray-600">活动日志功能开发中...</p>
      </div>
    </div>
  );
}
