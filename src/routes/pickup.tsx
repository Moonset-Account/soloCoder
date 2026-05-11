import { createSignal, createMemo, For, Show } from "solid-js";
import { createRouteAction, createRouteData, useAction, useRouteData } from "@solidjs/router";
import { getCurrentUser } from "~/server/session";
import { 
  getPickupList, 
  getPickupHistory, 
  getPendingPickups,
  sendPickupNotification, 
  acknowledgePickup, 
  confirmPickup
} from "~/server/api/pickup";
import { getOrders } from "~/server/api/orders";
import Toast from "~/components/Toast";

export const routeData = () => {
  return createRouteData(async () => {
    const user = await getCurrentUser();
    const [pickups, history, pending, readyOrders] = await Promise.all([
      getPickupList({}),
      getPickupHistory(),
      getPendingPickups(),
      getOrders({ status: "READY" as any }),
    ]);
    return { user, pickups, history, pending, readyOrders };
  });
};

const refreshAction = createRouteAction(async () => {
  return routeData.refetch();
});

const sendNotificationAction = createRouteAction(async (formData: FormData) => {
  const orderId = formData.get("orderId") as string;
  return sendPickupNotification(orderId);
});

const acknowledgeAction = createRouteAction(async (formData: FormData) => {
  const pickupId = formData.get("pickupId") as string;
  return acknowledgePickup(pickupId);
});

const confirmAction = createRouteAction(async (formData: FormData) => {
  const pickupId = formData.get("pickupId") as string;
  const notes = formData.get("notes") as string;
  return confirmPickup(pickupId, notes || undefined);
});

const PickupStatusLabels: Record<string, string> = {
  PENDING: "待通知",
  NOTIFIED: "已通知",
  ACKNOWLEDGED: "已确认",
  PICKED_UP: "已取货",
};

export default function PickupPage() {
  const data = useRouteData<typeof routeData>();
  const refresh = useAction(refreshAction);
  
  const [statusFilter, setStatusFilter] = createSignal<string>("ALL");
  const [searchQuery, setSearchQuery] = createSignal("");
  const [activeTab, setActiveTab] = createSignal<"pending" | "history">("pending");
  const [confirmNotes, setConfirmNotes] = createSignal("");
  const [toast, setToast] = createSignal<{ message: string; type: "success" | "error" } | null>(null);
  const [loading, setLoading] = createSignal(false);
  const [showConfirmModal, setShowConfirmModal] = createSignal<string | null>(null);

  const isAdmin = createMemo(() => data()?.user?.role === "ADMIN");

  const filteredPickups = createMemo(() => {
    let pickups: any[] = activeTab() === "pending" ? (data()?.pending as any[] || []) : (data()?.history as any[] || []);
    
    if (statusFilter() !== "ALL") {
      pickups = pickups.filter(p => p.status === statusFilter());
    }
    
    const query = searchQuery().toLowerCase();
    if (query) {
      pickups = pickups.filter(p => 
        p.order.orderNumber.toLowerCase().includes(query) ||
        p.order.title.toLowerCase().includes(query) ||
        p.order.customer.name.toLowerCase().includes(query) ||
        p.pickupCode.toLowerCase().includes(query)
      );
    }
    
    return pickups;
  });

  const stats = createMemo(() => {
    const pending = (data()?.pending as any[]) || [];
    return {
      totalPending: pending.length,
      pendingNotify: pending.filter((p: any) => p.status === "PENDING").length,
      notified: pending.filter((p: any) => p.status === "NOTIFIED").length,
      acknowledged: pending.filter((p: any) => p.status === "ACKNOWLEDGED").length,
      history: ((data()?.history as any[]) || []).length,
    };
  });

  const handleSendNotification = async (orderId: string) => {
    setLoading(true);
    try {
      await sendNotificationAction({ orderId });
      await refresh();
      setToast({ message: "取货通知已发送", type: "success" });
    } catch (error) {
      setToast({ message: (error as Error).message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledge = async (pickupId: string) => {
    setLoading(true);
    try {
      await acknowledgeAction({ pickupId });
      await refresh();
      setToast({ message: "已确认取货通知", type: "success" });
    } catch (error) {
      setToast({ message: (error as Error).message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPickup = async () => {
    if (!showConfirmModal()) return;
    
    setLoading(true);
    try {
      await confirmAction({ 
        pickupId: showConfirmModal()!, 
        notes: confirmNotes() 
      });
      await refresh();
      setConfirmNotes("");
      setShowConfirmModal(null);
      setToast({ message: "取货已确认完成", type: "success" });
    } catch (error) {
      setToast({ message: (error as Error).message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const getPickupStatusColor = (status: string) => {
    switch (status) {
      case "PICKED_UP": return "bg-green-100 text-green-800";
      case "ACKNOWLEDGED": return "bg-blue-100 text-blue-800";
      case "NOTIFIED": return "bg-yellow-100 text-yellow-800";
      case "PENDING": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div class="min-h-screen bg-gray-50">
      <header class="bg-white shadow-sm sticky top-0 z-10">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <a href="/" class="text-gray-400 hover:text-gray-600">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                </svg>
              </a>
              <h1 class="text-xl font-bold text-gray-900">取货通知管理</h1>
            </div>
            <button
              onClick={() => refresh()}
              disabled={loading()}
              class="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              刷新
            </button>
          </div>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">待处理总览</p>
            <p class="text-2xl font-bold text-gray-900">{stats().totalPending}</p>
          </div>
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">待通知</p>
            <p class="text-2xl font-bold text-gray-600">{stats().pendingNotify}</p>
          </div>
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">已通知</p>
            <p class="text-2xl font-bold text-yellow-600">{stats().notified}</p>
          </div>
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">已确认</p>
            <p class="text-2xl font-bold text-blue-600">{stats().acknowledged}</p>
          </div>
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">历史记录</p>
            <p class="text-2xl font-bold text-green-600">{stats().history}</p>
          </div>
        </div>

        <Show when={isAdmin() && data()?.readyOrders && (data()!.readyOrders as any[]).length > 0}>
          <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">待发送取货通知的订单</h2>
            <div class="space-y-3">
              <For each={data()?.readyOrders as any[]}>
                {(order: any) => (
                  <div class="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div>
                      <div class="flex items-center gap-2 mb-1">
                        <span class="font-mono text-sm text-gray-500">{order.orderNumber}</span>
                        <span class="px-2 py-0.5 bg-purple-100 text-purple-800 text-xs rounded-full">
                          待取货
                        </span>
                      </div>
                      <h3 class="font-medium text-gray-900">{order.title}</h3>
                      <p class="text-sm text-gray-500">{order.customer.name} · {order.quantity}份</p>
                    </div>
                    <Show when={!order.pickupInfo || order.pickupInfo.status === "PENDING"}>
                      <button
                        onClick={() => handleSendNotification(order.id)}
                        disabled={loading()}
                        class="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                      >
                        发送取货通知
                      </button>
                    </Show>
                    <Show when={order.pickupInfo && order.pickupInfo.status !== "PENDING"}>
                      <span class="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-lg">
                        已处理
                      </span>
                    </Show>
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>

        <div class="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div class="flex flex-col md:flex-row gap-4">
            <div class="flex gap-2">
              <button
                onClick={() => setActiveTab("pending")}
                class={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab() === "pending"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                待取货 ({stats().totalPending})
              </button>
              <button
                onClick={() => setActiveTab("history")}
                class={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab() === "history"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                历史记录 ({stats().history})
              </button>
            </div>
            <div class="flex-1" />
            <div class="flex-1 md:max-w-xs">
              <input
                type="text"
                placeholder="搜索订单号、客户名称或取货码..."
                value={searchQuery()}
                onInput={(e) => setSearchQuery(e.target.value)}
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={statusFilter()}
              onChange={(e) => setStatusFilter(e.target.value)}
              class="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="ALL">全部状态</option>
              <option value="PENDING">待通知</option>
              <option value="NOTIFIED">已通知</option>
              <option value="ACKNOWLEDGED">已确认</option>
              <option value="PICKED_UP">已取货</option>
            </select>
          </div>
        </div>

        <Show when={filteredPickups().length === 0} fallback={
          <div class="space-y-4">
            <For each={filteredPickups()}>
              {(pickup: any) => (
                <div class="bg-white rounded-lg shadow-sm overflow-hidden">
                  <div class="p-6">
                    <div class="flex flex-col md:flex-row md:items-start gap-4">
                      <div class="flex-1">
                        <div class="flex items-center gap-3 mb-2">
                          <span class="font-mono text-sm text-gray-500">{pickup.order.orderNumber}</span>
                          <span class={`px-2 py-0.5 text-xs rounded-full ${getPickupStatusColor(pickup.status)}`}>
                            {PickupStatusLabels[pickup.status] || pickup.status}
                          </span>
                        </div>
                        <h3 class="text-lg font-medium text-gray-900 mb-1">{pickup.order.title}</h3>
                        <p class="text-sm text-gray-500 mb-3">
                          {pickup.order.customer.name} · {pickup.order.customer.phone}
                        </p>
                        
                        <div class="flex flex-wrap gap-4 text-sm">
                          <div>
                            <span class="text-gray-500">取货码：</span>
                            <span class="font-mono font-bold text-purple-600">{pickup.pickupCode}</span>
                          </div>
                          {pickup.notifiedAt && (
                            <div>
                              <span class="text-gray-500">通知时间：</span>
                              <span class="text-gray-900">
                                {new Date(pickup.notifiedAt).toLocaleString('zh-CN')}
                              </span>
                            </div>
                          )}
                          {pickup.acknowledgedAt && (
                            <div>
                              <span class="text-gray-500">确认时间：</span>
                              <span class="text-gray-900">
                                {new Date(pickup.acknowledgedAt).toLocaleString('zh-CN')}
                              </span>
                            </div>
                          )}
                          {pickup.pickedUpAt && (
                            <div>
                              <span class="text-gray-500">取货时间：</span>
                              <span class="text-gray-900">
                                {new Date(pickup.pickedUpAt).toLocaleString('zh-CN')}
                              </span>
                            </div>
                          )}
                        </div>
                        
                        {pickup.customerNotes && (
                          <div class="mt-3 p-3 bg-yellow-50 rounded-lg">
                            <p class="text-sm text-yellow-800">
                              <span class="font-medium">客户备注：</span>{pickup.customerNotes}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      <Show when={isAdmin() && activeTab() === "pending"}>
                        <div class="flex flex-col md:flex-row gap-2">
                          <Show when={pickup.status === "NOTIFIED"}>
                            <button
                              onClick={() => handleAcknowledge(pickup.id)}
                              disabled={loading()}
                              class="px-4 py-2 bg-blue-100 text-blue-700 text-sm rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-50"
                            >
                              确认已收到
                            </button>
                          </Show>
                          <Show when={pickup.status === "NOTIFIED" || pickup.status === "ACKNOWLEDGED"}>
                            <button
                              onClick={() => setShowConfirmModal(pickup.id)}
                              disabled={loading()}
                              class="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                            >
                              确认取货
                            </button>
                          </Show>
                          <Show when={pickup.status === "PENDING"}>
                            <button
                              onClick={() => handleSendNotification(pickup.orderId)}
                              disabled={loading()}
                              class="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                            >
                              发送通知
                            </button>
                          </Show>
                        </div>
                      </Show>
                    </div>
                  </div>
                </div>
              )}
            </For>
          </div>
        }>
          <div class="bg-white rounded-lg shadow-sm p-12 text-center">
            <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
            </svg>
            <h3 class="text-lg font-medium text-gray-900 mb-2">
              {activeTab() === "pending" ? "暂无待取货订单" : "暂无历史记录"}
            </h3>
            <p class="text-gray-500">
              {activeTab() === "pending" 
                ? "所有订单都已处理完成" 
                : "还没有完成的取货记录"
              }
            </p>
          </div>
        </Show>
      </main>

      <Show when={showConfirmModal()}>
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div class="bg-white rounded-xl max-w-md w-full p-6">
            <h3 class="text-lg font-semibold text-gray-900 mb-4">确认取货</h3>
            <p class="text-sm text-gray-600 mb-4">
              确认客户已取货？可以添加备注信息。
            </p>
            <textarea
              value={confirmNotes()}
              onInput={(e) => setConfirmNotes(e.target.value)}
              placeholder="备注信息（可选）..."
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-4"
              rows={3}
            />
            <div class="flex gap-3">
              <button
                onClick={() => {
                  setShowConfirmModal(null);
                  setConfirmNotes("");
                }}
                class="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleConfirmPickup}
                disabled={loading()}
                class="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                确认完成
              </button>
            </div>
          </div>
        </div>
      </Show>

      <Show when={toast()}>
        <Toast 
          message={toast()!.message} 
          type={toast()!.type}
          onClose={() => setToast(null)}
        />
      </Show>
    </div>
  );
}
