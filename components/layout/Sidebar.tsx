'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { UserRole } from '@prisma/client';
import {
  Home,
  FileText,
  ClipboardList,
  Package,
  Users,
  Settings,
  LogOut,
  Wrench,
  MapPin,
  BarChart3,
} from 'lucide-react';

const roleRoutes = {
  [UserRole.STUDENT]: [
    { path: '/dashboard', label: '首页', icon: Home },
    { path: '/student/new', label: '我要报修', icon: Wrench },
    { path: '/student/orders', label: '我的报修', icon: FileText },
  ],
  [UserRole.DORM_MANAGER]: [
    { path: '/dashboard', label: '首页', icon: Home },
    { path: '/dispatch', label: '调度中心', icon: ClipboardList },
    { path: '/dispatch/buildings', label: '楼栋管理', icon: MapPin },
  ],
  [UserRole.TEAM_LEADER]: [
    { path: '/dashboard', label: '首页', icon: Home },
    { path: '/dispatch', label: '调度中心', icon: ClipboardList },
    { path: '/worker/orders', label: '工单管理', icon: FileText },
    { path: '/reports', label: '统计报表', icon: BarChart3 },
    { path: '/audit', label: '审计日志', icon: Settings },
  ],
  [UserRole.MAINTENANCE_WORKER]: [
    { path: '/dashboard', label: '首页', icon: Home },
    { path: '/worker/orders', label: '我的工单', icon: FileText },
    { path: '/worker/available', label: '可抢工单', icon: ClipboardList },
  ],
  [UserRole.WAREHOUSE_MANAGER]: [
    { path: '/dashboard', label: '首页', icon: Home },
    { path: '/warehouse/inventory', label: '备件库存', icon: Package },
    { path: '/warehouse/requests', label: '领用申请', icon: ClipboardList },
  ],
};

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (!user) return null;

  const routes = roleRoutes[user.role] || [];

  return (
    <div className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-gray-900 text-white">
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex items-center h-16 flex-shrink-0 px-4 bg-gray-800">
          <div className="h-10 w-10 bg-primary-600 rounded-lg flex items-center justify-center mr-3">
            <Wrench className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold">后勤报修</h1>
            <p className="text-xs text-gray-400">校园服务平台</p>
          </div>
        </div>

        <div className="px-4 py-4 border-b border-gray-700">
          <div className="flex items-center">
            <div className="h-10 w-10 rounded-full bg-primary-600 flex items-center justify-center text-white font-medium">
              {user.name.charAt(0)}
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-white">{user.name}</p>
              <p className="text-xs text-gray-400">{user.role}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {routes.map((route) => {
            const Icon = route.icon;
            const isActive = pathname === route.path || pathname?.startsWith(route.path + '/');
            return (
              <Link
                key={route.path}
                href={route.path}
                className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive
                    ? 'bg-gray-700 text-white'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }`}
              >
                <Icon className="mr-3 h-5 w-5 flex-shrink-0" />
                {route.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex-shrink-0 p-4 border-t border-gray-700">
        <button
          onClick={logout}
          className="w-full flex items-center px-2 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white rounded-md transition-colors"
        >
          <LogOut className="mr-3 h-5 w-5" />
          退出登录
        </button>
      </div>
    </div>
  );
}
