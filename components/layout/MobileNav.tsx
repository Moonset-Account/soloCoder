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
  Wrench,
  MapPin,
  BarChart3,
  User,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';

const roleRoutes = {
  [UserRole.STUDENT]: [
    { path: '/dashboard', label: '首页', icon: Home },
    { path: '/student/new', label: '报修', icon: Wrench },
    { path: '/student/orders', label: '记录', icon: FileText },
  ],
  [UserRole.DORM_MANAGER]: [
    { path: '/dashboard', label: '首页', icon: Home },
    { path: '/dispatch', label: '调度', icon: ClipboardList },
    { path: '/dispatch/buildings', label: '楼栋', icon: MapPin },
  ],
  [UserRole.TEAM_LEADER]: [
    { path: '/dashboard', label: '首页', icon: Home },
    { path: '/dispatch', label: '调度', icon: ClipboardList },
    { path: '/worker/orders', label: '工单', icon: FileText },
    { path: '/reports', label: '报表', icon: BarChart3 },
  ],
  [UserRole.MAINTENANCE_WORKER]: [
    { path: '/dashboard', label: '首页', icon: Home },
    { path: '/worker/orders', label: '工单', icon: FileText },
    { path: '/worker/available', label: '抢单', icon: ClipboardList },
  ],
  [UserRole.WAREHOUSE_MANAGER]: [
    { path: '/dashboard', label: '首页', icon: Home },
    { path: '/warehouse/inventory', label: '库存', icon: Package },
    { path: '/warehouse/requests', label: '申请', icon: ClipboardList },
  ],
};

export default function MobileNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  const routes = roleRoutes[user.role] || [];

  return (
    <div className="lg:hidden">
      <div className="fixed top-0 left-0 right-0 z-40 bg-gray-900 text-white h-16 flex items-center justify-between px-4">
        <div className="flex items-center">
          <div className="h-10 w-10 bg-primary-600 rounded-lg flex items-center justify-center mr-3">
            <Wrench className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold">后勤报修</h1>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-md hover:bg-gray-700"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-30 bg-black bg-opacity-50" onClick={() => setIsOpen(false)}>
          <div
            className="fixed top-16 left-0 right-0 bg-gray-900 pb-4 px-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center py-4 border-b border-gray-700">
              <div className="h-10 w-10 rounded-full bg-primary-600 flex items-center justify-center text-white font-medium">
                {user.name.charAt(0)}
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-white">{user.name}</p>
                <p className="text-xs text-gray-400">{user.role}</p>
              </div>
            </div>
            <nav className="mt-4 space-y-1">
              {routes.map((route) => {
                const Icon = route.icon;
                const isActive = pathname === route.path;
                return (
                  <Link
                    key={route.path}
                    href={route.path}
                    onClick={() => setIsOpen(false)}
                    className={`flex items-center px-2 py-2 text-sm font-medium rounded-md ${
                      isActive
                        ? 'bg-gray-700 text-white'
                        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {route.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900 text-white border-t border-gray-700">
        <div className="flex justify-around py-2">
          {routes.slice(0, 4).map((route) => {
            const Icon = route.icon;
            const isActive = pathname === route.path || pathname?.startsWith(route.path + '/');
            return (
              <Link
                key={route.path}
                href={route.path}
                className={`flex flex-col items-center py-1 px-3 rounded-lg transition-colors ${
                  isActive ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs mt-1">{route.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
