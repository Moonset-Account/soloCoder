import {
  createRootRoute,
  Outlet,
  Link,
  ScrollRestoration,
  useRouterState,
} from "@tanstack/react-router";
import { Body, Head, Html, Meta, Scripts } from "@tanstack/react-start";
import React, { Suspense, useState } from "react";
import { TanStackRouterDevtools } from "@tanstack/router-devtools";
import "../styles/app.css";
import { getCurrentUser, isAdmin, getUsers } from "~/lib/auth";

const TanStackRouterDevtoolsInProduction =
  process.env.NODE_ENV === "production"
    ? () => null
    : React.lazy(() =>
        import("@tanstack/router-devtools").then((res) => ({
          default: res.TanStackRouterDevtools,
        }))
      );

export const Route = createRootRoute({
  meta: () => [
    {
      charSet: "utf-8",
    },
    {
      name: "viewport",
      content: "width=device-width, initial-scale=1",
    },
    {
      title: "二手书店多平台自动比价改价助手",
    },
  ],
  component: RootComponent,
});

function NavLink({
  to,
  children,
  icon,
}: {
  to: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  const routerState = useRouterState();
  const isActive = routerState.location.pathname === to;

  return (
    <Link
      to={to}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
        isActive
          ? "bg-primary-100 text-primary-700 font-medium"
          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
      }`}
    >
      {icon}
      {children}
    </Link>
  );
}

function RootComponent() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("user-1");
  const users = getUsers();
  const currentUser = users.find((u) => u.id === selectedUserId) || users[0];
  const isCurrentUserAdmin = isAdmin(currentUser);

  return (
    <Html>
      <Head>
        <Meta />
      </Head>
      <Body>
        <div className="min-h-screen bg-gray-50">
          <nav className="bg-white border-b border-gray-200 sticky top-0 z-30">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                <div className="flex items-center gap-3">
                  <button
                    className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  >
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6h16M4 12h16M4 18h16"
                      />
                    </svg>
                  </button>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                      书
                    </div>
                    <span className="font-bold text-gray-900 hidden sm:block">
                      二手书店比价助手
                    </span>
                  </div>
                </div>

                <div className="hidden lg:flex items-center gap-1">
                  <NavLink to="/">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      />
                    </svg>
                    主流程
                  </NavLink>
                  <NavLink to="/dashboard">
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                      />
                    </svg>
                    统计看板
                  </NavLink>
                  {isCurrentUserAdmin && (
                    <NavLink to="/admin">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      管理后台
                    </NavLink>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="hidden sm:block">
                    <label className="text-xs text-gray-500">切换用户:</label>
                    <select
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="ml-2 text-sm border rounded px-2 py-1"
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role === "admin" ? "管理员" : "用户"})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-full">
                    <div className="w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center text-white text-xs font-medium">
                      {currentUser.name.charAt(0)}
                    </div>
                    <span className="text-sm text-gray-700 hidden md:block">
                      {currentUser.name}
                    </span>
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded ${
                        isCurrentUserAdmin
                          ? "bg-warning-100 text-warning-700"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {isCurrentUserAdmin ? "管理员" : "用户"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </nav>

          {isSidebarOpen && (
            <div className="fixed inset-0 z-40 lg:hidden">
              <div
                className="fixed inset-0 bg-black/50"
                onClick={() => setIsSidebarOpen(false)}
              />
              <div className="fixed left-0 top-0 bottom-0 w-64 bg-white shadow-xl p-4">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                    书
                  </div>
                  <span className="font-bold text-gray-900">比价助手</span>
                </div>
                <nav className="space-y-1">
                  <NavLink to="/">主流程</NavLink>
                  <NavLink to="/dashboard">统计看板</NavLink>
                  {isCurrentUserAdmin && (
                    <NavLink to="/admin">管理后台</NavLink>
                  )}
                </nav>
              </div>
            </div>
          )}

          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <Outlet />
          </main>
        </div>
        <ScrollRestoration />
        <Scripts />
        <Suspense>
          <TanStackRouterDevtoolsInProduction />
        </Suspense>
      </Body>
    </Html>
  );
}
