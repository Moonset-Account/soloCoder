'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useAuth } from '@/components/providers/AuthProvider';
import { getStatusText, getStatusColor, formatDate } from '@/lib/utils';
import { FileText, Users, Wrench, Clock, TrendingUp } from 'lucide-react';
import Link from 'next/link';

interface WorkOrder {
  id: string;
  title: string;
  status: string;
  priority: string;
  createdAt: string;
}

interface Stats {
  totalOrders: number;
  pendingOrders: number;
  inProgressOrders: number;
  completedOrders: number;
}

export default function DashboardPage() {
  const { user, token } = useAuth();
  const [recentOrders, setRecentOrders] = useState<WorkOrder[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalOrders: 0,
    pendingOrders: 0,
    inProgressOrders: 0,
    completedOrders: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  const fetchDashboardData = async () => {
    if (!token) return;

    try {
      const response = await fetch('/api/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setRecentOrders(data.recentOrders || []);
        setStats(data.stats || {
          totalOrders: 0,
          pendingOrders: 0,
          inProgressOrders: 0,
          completedOrders: 0,
        });
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const statsCards = [
    {
      label: '总工单',
      value: stats.totalOrders,
      icon: FileText,
      color: 'bg-blue-500',
    },
    {
      label: '待处理',
      value: stats.pendingOrders,
      icon: Clock,
      color: 'bg-yellow-500',
    },
    {
      label: '进行中',
      value: stats.inProgressOrders,
      icon: Wrench,
      color: 'bg-orange-500',
    },
    {
      label: '已完成',
      value: stats.completedOrders,
      icon: TrendingUp,
      color: 'bg-green-500',
    },
  ];

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">欢迎回来，{user?.name}</h1>
          <p className="text-gray-600 mt-1">
            {user?.role === 'STUDENT' && '快速报修，查看您的报修进度'}
            {user?.role === 'DORM_MANAGER' && '管理楼栋工单，高效调度'}
            {user?.role === 'TEAM_LEADER' && '统筹调度，查看团队绩效'}
            {user?.role === 'MAINTENANCE_WORKER' && '查看您的工单，高效处理'}
            {user?.role === 'WAREHOUSE_MANAGER' && '管理备件库存，处理领用申请'}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statsCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
                <div className="flex items-center">
                  <div className={`${stat.color} p-3 rounded-lg`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-2xl font-bold text-gray-900">
                      {isLoading ? '-' : stat.value}
                    </p>
                    <p className="text-sm text-gray-600">{stat.label}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">最近工单</h2>
            <Link
              href={user?.role === 'STUDENT' ? '/student/orders' : '/worker/orders'}
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              查看全部
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse flex items-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">暂无工单记录</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/orders/${order.id}`}
                  className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{order.title}</p>
                    <p className="text-xs text-gray-500 mt-1">{formatDate(order.createdAt)}</p>
                  </div>
                  <span className={`ml-3 badge ${getStatusColor(order.status)}`}>
                    {getStatusText(order.status)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {(user?.role === 'STUDENT') && (
          <div className="mt-8">
            <Link
              href="/student/new"
              className="btn-primary w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-lg"
            >
              <Wrench className="mr-2 h-6 w-6" />
              我要报修
            </Link>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
