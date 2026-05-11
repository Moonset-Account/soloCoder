import type { ReactNode } from "react";
import { Form, NavLink, useLocation } from "react-router";
import {
  roleLabels,
  canManageInbound,
  canManageReceipt,
  canViewAnalytics,
} from "~/lib/auth.server";
import type { UserWithRole } from "~/lib/auth.server";

interface LayoutProps {
  user: UserWithRole | null;
  children: ReactNode;
}

export function Layout({ user, children }: LayoutProps) {
  const location = useLocation();
  const isLoginPage = location.pathname === "/login";

  if (isLoginPage || !user) {
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar user={user} />
      <div className="flex-1 flex flex-col">
        <Header user={user} />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

function Sidebar({ user }: { user: UserWithRole }) {
  const location = useLocation();

  const navItems = [
    { to: "/", label: "工作台", icon: "🏠", roles: ["ADMIN", "WAREHOUSE", "OPERATOR"] as UserRole[] },
    { to: "/inventory", label: "库存管理", icon: "📦", roles: ["ADMIN", "WAREHOUSE", "OPERATOR"] as UserRole[] },
    { to: "/batches", label: "批次追踪", icon: "🔢", roles: ["ADMIN", "WAREHOUSE", "OPERATOR"] as UserRole[] },
    { to: "/stock-changes", label: "库存变更", icon: "📊", roles: ["ADMIN", "WAREHOUSE", "OPERATOR"] as UserRole[] },
    { to: "/receipts", label: "领料单据", icon: "📝", roles: ["ADMIN", "WAREHOUSE", "OPERATOR"] as UserRole[] },
    { to: "/alerts", label: "预警中心", icon: "⚠️", roles: ["ADMIN", "WAREHOUSE", "OPERATOR"] as UserRole[] },
    { to: "/analytics", label: "统计分析", icon: "📈", roles: ["ADMIN", "WAREHOUSE"] as UserRole[] },
  ];

  const visibleItems = navItems.filter((item) => item.roles.includes(user.role));

  return (
    <aside className="hidden md:flex flex-col w-56 bg-slate-900 text-white">
      <div className="p-4 border-b border-slate-700">
        <h1 className="text-lg font-bold flex items-center gap-2">
          <span>🏭</span>
          <span>模具厂领料</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">电子化与损耗监控</p>
      </div>

      <nav className="flex-1 p-2 space-y-1">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-700">
        <div className="text-xs text-slate-400">当前角色</div>
        <div className="text-sm font-medium mt-1">{roleLabels[user.role]}</div>
      </div>
    </aside>
  );
}

function Header({ user }: { user: UserWithRole }) {
  return (
    <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-3">
      <div className="flex items-center justify-between">
        <div className="md:hidden flex items-center gap-2">
          <span className="text-xl">🏭</span>
          <span className="font-bold">模具厂领料</span>
        </div>
        <div className="flex-1 md:hidden" />
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <div className="text-sm font-medium">{user.name}</div>
            <div className="text-xs text-slate-500">{roleLabels[user.role]}</div>
          </div>
          <Form method="post" action="/logout">
            <button type="submit" className="btn-secondary text-sm">
              退出登录
            </button>
          </Form>
        </div>
      </div>
    </header>
  );
}

export function MobileNav({ user }: { user: UserWithRole }) {
  const navItems = [
    { to: "/", label: "工作台", icon: "🏠" },
    { to: "/inventory", label: "库存", icon: "📦" },
    { to: "/batches", label: "批次", icon: "🔢" },
    { to: "/receipts", label: "领料", icon: "📝" },
    { to: "/alerts", label: "预警", icon: "⚠️" },
    { to: canViewAnalytics(user.role) ? "/analytics" : "/stock-changes", label: canViewAnalytics(user.role) ? "分析" : "变更", icon: "📈" },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-40">
      <div className="flex justify-around py-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2 py-1 text-xs ${
                isActive ? "text-blue-600" : "text-slate-500"
              }`
            }
          >
            <span className="text-lg">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
