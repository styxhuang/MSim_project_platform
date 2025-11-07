import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { dashboardApi, projectApi } from '../lib/api';
import { Link } from 'react-router-dom';
import { Briefcase, DollarSign, Star, TrendingUp, Clock, CheckCircle } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalEarnings: 0,
    avgRating: 0,
    pendingApplications: 0,
  });
  const [recentProjects, setRecentProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      // 使用 dashboard API 获取统计数据
      const dashboardData = await dashboardApi.getDashboard() as any;

      setStats({
        totalProjects: dashboardData.totalProjects || 0,
        activeProjects: dashboardData.activeProjects || 0,
        completedProjects: dashboardData.completedProjects || 0,
        totalEarnings: dashboardData.totalEarnings || 0,
        avgRating: dashboardData.avgRating || 0,
        pendingApplications: dashboardData.pendingApplications || 0,
      });

      setRecentProjects(dashboardData.recentProjects?.slice(0, 5) || []);
    } catch (error) {
      console.error('加载数据失败:', error);
      // 失败时使用默认值
      setStats({
        totalProjects: 0,
        activeProjects: 0,
        completedProjects: 0,
        totalEarnings: 0,
        avgRating: 0,
        pendingApplications: 0,
      });
      setRecentProjects([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">加载中...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">
          欢迎回来，{user?.full_name}
        </h1>
        {user?.role === 'client' && (
          <Link
            to="/projects/new"
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            发布新项目
          </Link>
        )}
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">总项目数</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalProjects}</p>
            </div>
            <Briefcase className="w-12 h-12 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">进行中</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.activeProjects}</p>
            </div>
            <Clock className="w-12 h-12 text-orange-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">已完成</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.completedProjects}</p>
            </div>
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
        </div>

        {user?.role === 'engineer' ? (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">总收入</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  ¥{stats.totalEarnings.toLocaleString()}
                </p>
              </div>
              <DollarSign className="w-12 h-12 text-green-600" />
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">待处理申请</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.pendingApplications}</p>
              </div>
              <TrendingUp className="w-12 h-12 text-purple-600" />
            </div>
          </div>
        )}
      </div>

      {user?.role === 'engineer' && stats.avgRating > 0 && (
        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg shadow p-6">
          <div className="flex items-center space-x-4">
            <Star className="w-12 h-12 text-yellow-600" />
            <div>
              <p className="text-sm text-gray-600">平均评分</p>
              <p className="text-3xl font-bold text-gray-900">{stats.avgRating.toFixed(1)}/5.0</p>
            </div>
          </div>
        </div>
      )}

      {/* 最近项目 */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b">
          <h2 className="text-xl font-bold text-gray-900">最近项目</h2>
        </div>
        <div className="divide-y">
          {recentProjects.length === 0 ? (
            <div className="p-6 text-center text-gray-600">
              暂无项目
            </div>
          ) : (
            recentProjects.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="block p-6 hover:bg-gray-50 transition-colors"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{project.title}</h3>
                    <p className="text-sm text-gray-600 mt-1">{project.category}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    project.status === 'completed' ? 'bg-green-100 text-green-800' :
                    project.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                    project.status === 'open' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {project.status === 'completed' ? '已完成' :
                     project.status === 'in_progress' ? '进行中' :
                     project.status === 'open' ? '待接单' :
                     project.status === 'draft' ? '草稿' : '已取消'}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
