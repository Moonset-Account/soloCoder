import { A } from "@solidjs/router";
import { createSignal } from "solid-js";
import { useAppStore } from "~/lib/store";
import { getRoleLabel } from "~/lib/utils";

export default function Layout(props: { children: any }) {
  const store = useAppStore();
  const [mobileMenuOpen, setMobileMenuOpen] = createSignal(false);
  const [userMenuOpen, setUserMenuOpen] = createSignal(false);

  const navItems = [
    { path: "/", label: "首页", icon: "📊" },
    { path: "/inventory", label: "库存管理", icon: "📦" },
    { path: "/dashboard", label: "预警分析", icon: "📈" }
  ];

  return (
    <div class="min-h-screen flex flex-col">
      <header class="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div class="container flex items-center justify-between h-16">
          <div class="flex items-center gap-3">
            <div class="text-2xl">🧪</div>
            <h1 class="text-lg font-semibold text-gray-900 hidden sm:block">
              试剂耗材库存预警平台
            </h1>
            <button
              class="sm:hidden p-2 hover:bg-gray-100 rounded"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen())}
            >
              ☰
            </button>
          </div>

          <nav class="hidden sm:flex items-center gap-1">
            {navItems.map(item => (
              <A
                href={item.path}
                activeClass="bg-blue-50 text-blue-600"
                class="px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors flex items-center gap-1.5"
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </A>
            ))}
          </nav>

          <div class="relative">
            <button
              class="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-gray-100"
              onClick={() => setUserMenuOpen(!userMenuOpen())}
            >
              <div class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-medium">
                {store.currentUser()?.name.charAt(0)}
              </div>
              <div class="hidden sm:block text-left">
                <div class="text-sm font-medium text-gray-900">{store.currentUser()?.name}</div>
                <div class="text-xs text-gray-500">{getRoleLabel(store.currentUser()?.role || "")}</div>
              </div>
              <span class="text-gray-400">▼</span>
            </button>

            {userMenuOpen() && (
              <div class="absolute right-0 top-full mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
                <div class="px-4 py-2 border-b border-gray-200">
                  <div class="text-sm font-medium text-gray-900">{store.currentUser()?.name}</div>
                  <div class="text-xs text-gray-500">{store.currentUser()?.email}</div>
                  <div class="text-xs text-gray-500 mt-0.5">
                    角色: {getRoleLabel(store.currentUser()?.role || "")}
                  </div>
                </div>
                <button
                  class="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-100"
                  onClick={() => {
                    store.addNotification("info", "退出登录功能（演示）");
                    setUserMenuOpen(false);
                  }}
                >
                  退出登录
                </button>
              </div>
            )}
          </div>
        </div>

        {mobileMenuOpen() && (
          <nav class="sm:hidden border-t border-gray-200 bg-white">
            {navItems.map(item => (
              <A
                href={item.path}
                activeClass="bg-blue-50 text-blue-600"
                class="block px-4 py-3 text-sm font-medium text-gray-600 border-b border-gray-100 flex items-center gap-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </A>
            ))}
          </nav>
        )}
      </header>

      {store.notifications().length > 0 && (
        <div class="fixed top-20 right-4 z-50 flex flex-col gap-2">
          {store.notifications().map(notif => (
            <div
              class={`alert ${notif.type === "success" ? "alert-success" : notif.type === "error" ? "alert-danger" : notif.type === "warning" ? "alert-warning" : "alert-info"} shadow-lg`}
            >
              {notif.message}
              <button
                class="ml-2 text-gray-500 hover:text-gray-700"
                onClick={() => store.removeNotification(notif.id)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <main class="flex-1 py-6">
        <div class="container">
          {props.children}
        </div>
      </main>

      <footer class="bg-white border-t border-gray-200 py-4">
        <div class="container text-center text-sm text-gray-500">
          科研实验室试剂耗材库存预警平台 © 2024
        </div>
      </footer>
    </div>
  );
}
