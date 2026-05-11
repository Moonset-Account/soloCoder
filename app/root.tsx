import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useRouteError,
  Link,
  redirect,
} from "react-router";
import type { Route } from "./+types/root";
import { useState, useEffect } from "react";

export function links() {
  return [
    {
      rel: "stylesheet",
      href: "https://cdn.jsdelivr.net/npm/tailwindcss@3.4.13/dist/tailwind.min.css",
    },
  ];
}

export function meta() {
  return [
    { title: "自媒体多账号评论区负面词监控预警" },
    { name: "description", content: "实时监控自媒体评论区负面词汇，提供智能预警与处置闭环" },
  ];
}

export async function loader() {
  return { ok: true };
}

export function action({ request }: Route.ActionArgs) {
  const url = new URL(request.url);
  url.pathname = "/alerts";
  return redirect(url.toString());
}

export default function App() {
  const [viewMode, setViewMode] = useState<"operation" | "review">("operation");

  return (
    <html lang="zh-CN" className="h-full">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="h-full bg-gray-50">
        <div className="min-h-screen flex flex-col">
          <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between h-16">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                  <div>
                    <h1 className="text-lg font-semibold text-gray-900">评论监控预警</h1>
                    <p className="text-xs text-gray-500 hidden sm:block">自媒体多账号管理系统</p>
                  </div>
                </div>

                <nav className="hidden md:flex items-center gap-1">
                  <NavLink to="/alerts" label="运营视图" active={viewMode === "operation"} />
                  <NavLink to="/review" label="审核视图" active={viewMode === "review"} />
                </nav>

                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex bg-gray-100 rounded-lg p-1 text-sm">
                    <button
                      onClick={() => setViewMode("operation")}
                      className={`px-3 py-1.5 rounded-md transition-colors ${
                        viewMode === "operation"
                          ? "bg-white text-gray-900 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      运营视图
                    </button>
                    <button
                      onClick={() => setViewMode("review")}
                      className={`px-3 py-1.5 rounded-md transition-colors ${
                        viewMode === "review"
                          ? "bg-white text-gray-900 shadow-sm"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      审核视图
                    </button>
                  </div>
                  <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-gray-600">管</span>
                  </div>
                </div>
              </div>
            </div>
          </header>

          <nav className="md:hidden bg-white border-b border-gray-200 overflow-x-auto">
            <div className="flex px-4 gap-2 min-w-max">
              <MobileNavLink to="/alerts" label="告警处置" />
              <MobileNavLink to="/review" label="人工复核" />
              <MobileNavLink to="/comments" label="评论样本" />
              <MobileNavLink to="/keywords" label="关键词" />
            </div>
          </nav>

          <main className="flex-1">
            <Outlet context={{ viewMode }} />
          </main>
        </div>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

function NavLink({ to, label, active }: { to: string; label: string; active: boolean }) {
  return (
    <Link
      to={to}
      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
        active ? "bg-gray-100 text-gray-900" : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
      }`}
    >
      {label}
    </Link>
  );
}

function MobileNavLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="px-3 py-2 text-sm text-gray-600 border-b-2 border-transparent hover:border-blue-500 hover:text-blue-600"
    >
      {label}
    </Link>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();

  if (isRouteErrorResponse(error)) {
    return (
      <html lang="zh-CN">
        <head>
          <Meta />
          <Links />
        </head>
        <body className="h-full bg-gray-50">
          <div className="h-full flex items-center justify-center p-4">
            <div className="text-center max-w-md">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {error.status === 404 ? "页面不存在" : `错误 ${error.status}`}
              </h1>
              <p className="text-gray-500 mb-6">
                {error.status === 404
                  ? "您访问的页面可能已被移除或链接有误"
                  : error.statusText || "发生了未知错误"}
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                返回首页
              </Link>
            </div>
          </div>
        </body>
      </html>
    );
  }

  return (
    <html lang="zh-CN">
      <head>
        <Meta />
        <Links />
      </head>
      <body className="h-full bg-gray-50">
        <div className="h-full flex items-center justify-center p-4">
          <div className="text-center max-w-md">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">系统错误</h1>
            <p className="text-gray-500 mb-6">
              {error instanceof Error ? error.message : "发生了未知错误，请刷新页面重试"}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              刷新页面
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
