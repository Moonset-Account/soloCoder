import { createRouteAction, createRouteData, Form, useAction, useRouteData } from "@solidjs/router";
import { getCurrentUser, logout } from "~/server/session";
import { getOrders } from "~/server/api/orders";
import { For, Show } from "solid-js";

export const routeData = () => {
  return createRouteData(async () => {
    const user = await getCurrentUser();
    const orders = await getOrders({ sortBy: "priority" as any, sortOrder: "desc" });
    return { user, orders };
  });
};

const logoutAction = createRouteAction(async () => {
  return logout();
});

export default function HomePage() {
  const data = useRouteData<typeof routeData>();
  const action = useAction(logoutAction);

  return (
    <div class="min-h-screen bg-gray-50">
      <header class="bg-white shadow-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div>
              <h1 class="text-xl font-bold text-gray-900">图文快印店管理系统</h1>
              <p class="text-sm text-gray-500">订单排产与取货通知工具</p>
            </div>
          </div>
          <div class="flex items-center gap-4">
            <Show when={data()?.user}>
              <div class="text-right">
                <p class="text-sm font-medium text-gray-900">{data()?.user?.name}</p>
                <p class="text-xs text-gray-500">{data()?.user?.role}</p>
              </div>
              <Form action={logoutAction} method="post">
                <button
                  type="submit"
                  class="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  退出登录
                </button>
              </Form>
            </Show>
          </div>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <a href="/scheduling" class="block">
            <div class="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100">
              <div class="flex items-start gap-4">
                <div class="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                </div>
                <div class="flex-1">
                  <h2 class="text-lg font-semibold text-gray-900 mb-1">订单排产管理</h2>
                  <p class="text-gray-500 text-sm mb-3">管理订单状态、跟踪工序进度、分配生产任务</p>
                  <div class="flex flex-wrap gap-2">
                    <span class="px-2 py-1 bg-yellow-50 text-yellow-700 text-xs rounded-full">工序追踪</span>
                    <span class="px-2 py-1 bg-green-50 text-green-700 text-xs rounded-full">生产负载</span>
                    <span class="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">批量操作</span>
                  </div>
                </div>
              </div>
            </div>
          </a>

          <a href="/pickup" class="block">
            <div class="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100">
              <div class="flex items-start gap-4">
                <div class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div class="flex-1">
                  <h2 class="text-lg font-semibold text-gray-900 mb-1">取货通知管理</h2>
                  <p class="text-gray-500 text-sm mb-3">发送取货通知、管理取货回执、查看历史记录</p>
                  <div class="flex flex-wrap gap-2">
                    <span class="px-2 py-1 bg-purple-50 text-purple-700 text-xs rounded-full">取货码</span>
                    <span class="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-full">回执追踪</span>
                    <span class="px-2 py-1 bg-red-50 text-red-700 text-xs rounded-full">历史记录</span>
                  </div>
                </div>
              </div>
            </div>
          </a>
        </div>

        <Show when={data()?.user}>
          <div class="mt-8">
            <h3 class="text-lg font-semibold text-gray-900 mb-4">待处理订单概览</h3>
            <Show when={data()?.orders && data()!.orders.length > 0} fallback={
              <div class="bg-white rounded-xl shadow-sm p-8 text-center">
                <p class="text-gray-500">暂无订单</p>
              </div>
            }>
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <For each={data()?.orders?.slice(0, 6)}>
                  {(order) => (
                    <div class="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
                      <div class="flex justify-between items-start mb-2">
                        <span class="text-sm font-mono text-gray-500">{order.orderNumber}</span>
                        <span class={`px-2 py-1 text-xs rounded-full ${
                          order.status === "PENDING" ? "bg-gray-100 text-gray-700" :
                          order.status === "IN_PRODUCTION" ? "bg-blue-100 text-blue-700" :
                          order.status === "READY" ? "bg-green-100 text-green-700" :
                          "bg-gray-100 text-gray-700"
                        }`}>
                          {order.status === "PENDING" ? "待处理" :
                           order.status === "IN_PRODUCTION" ? "生产中" :
                           order.status === "READY" ? "待取货" :
                           order.status === "COMPLETED" ? "已完成" :
                           order.status}
                        </span>
                      </div>
                      <h4 class="font-medium text-gray-900 mb-1">{order.title}</h4>
                      <p class="text-sm text-gray-500">{order.customer.name}</p>
                      <div class="mt-3 flex justify-between items-center text-xs text-gray-500">
                        <span>截止: {new Date(order.dueDate).toLocaleDateString()}</span>
                        <span>¥{order.totalPrice.toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </div>
        </Show>
      </main>
    </div>
  );
}
