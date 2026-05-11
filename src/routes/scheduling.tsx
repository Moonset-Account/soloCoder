import { createSignal, createMemo, For, Show } from "solid-js";
import { createRouteAction, createRouteData, Form, useAction, useRouteData } from "@solidjs/router";
import { getOrders, getWorkload } from "~/server/api/orders";
import { updateTaskStatus, assignTask, batchUpdateTasks, batchAssignTasks } from "~/server/api/tasks";
import { getCurrentUser } from "~/server/session";
import Toast from "~/components/Toast";

export const routeData = () => {
  return createRouteData(async () => {
    const user = await getCurrentUser();
    const [orders, workload] = await Promise.all([
      getOrders({}),
      getWorkload(),
    ]);
    return { user, orders, workload };
  });
};

const refreshAction = createRouteAction(async () => {
  return routeData.refetch();
});

const updateTaskAction = createRouteAction(async (formData: FormData) => {
  const taskId = formData.get("taskId") as string;
  const status = formData.get("status") as string;
  return updateTaskStatus(taskId, status as any);
});

const assignTaskAction = createRouteAction(async (formData: FormData) => {
  const taskId = formData.get("taskId") as string;
  const userId = formData.get("userId") as string;
  return assignTask(taskId, userId);
});

const ProcessTypeLabels: Record<string, string> = {
  DESIGN: "设计",
  PRINTING: "印刷",
  CUTTING: "裁切",
  BINDING: "装订",
  PACKAGING: "包装",
  QC: "质检",
};

const TaskStatusLabels: Record<string, string> = {
  PENDING: "待处理",
  IN_PROGRESS: "进行中",
  COMPLETED: "已完成",
  SKIPPED: "已跳过",
};

const OrderStatusLabels: Record<string, string> = {
  PENDING: "待处理",
  IN_PRODUCTION: "生产中",
  READY: "待取货",
  DELIVERED: "已交付",
  COMPLETED: "已完成",
  CANCELLED: "已取消",
};

export default function SchedulingPage() {
  const data = useRouteData<typeof routeData>();
  const refresh = useAction(refreshAction);
  
  const [statusFilter, setStatusFilter] = createSignal<string>("ALL");
  const [searchQuery, setSearchQuery] = createSignal("");
  const [sortBy, setSortBy] = createSignal<string>("priority");
  const [sortOrder, setSortOrder] = createSignal<"asc" | "desc">("desc");
  const [selectedTasks, setSelectedTasks] = createSignal<Set<string>>(new Set());
  const [toast, setToast] = createSignal<{ message: string; type: "success" | "error" } | null>(null);
  const [showBatchPanel, setShowBatchPanel] = createSignal(false);
  const [batchOperation, setBatchOperation] = createSignal<string | null>(null);
  const [loading, setLoading] = createSignal(false);

  const isAdmin = createMemo(() => data()?.user?.role === "ADMIN");

  const filteredOrders = createMemo(() => {
    let orders = data()?.orders || [];
    
    if (statusFilter() !== "ALL") {
      orders = orders.filter(o => o.status === statusFilter());
    }
    
    const query = searchQuery().toLowerCase();
    if (query) {
      orders = orders.filter(o => 
        o.orderNumber.toLowerCase().includes(query) ||
        o.title.toLowerCase().includes(query) ||
        o.customer.name.toLowerCase().includes(query)
      );
    }
    
    orders = [...orders].sort((a, b) => {
      let comparison = 0;
      if (sortBy() === "dueDate") {
        comparison = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      } else if (sortBy() === "priority") {
        comparison = a.priority - b.priority;
      } else {
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return sortOrder() === "asc" ? comparison : -comparison;
    });
    
    return orders;
  });

  const stats = createMemo(() => {
    const orders = data()?.orders || [];
    const tasks = data()?.workload?.tasks || [];
    return {
      total: orders.length,
      pending: orders.filter(o => o.status === "PENDING").length,
      inProduction: orders.filter(o => o.status === "IN_PRODUCTION").length,
      ready: orders.filter(o => o.status === "READY").length,
      tasksInProgress: tasks.filter((t: any) => t.status === "IN_PROGRESS").length,
      tasksPending: tasks.filter((t: any) => t.status === "PENDING").length,
    };
  });

  const toggleTaskSelection = (taskId: string) => {
    const newSet = new Set(selectedTasks());
    if (newSet.has(taskId)) {
      newSet.delete(taskId);
    } else {
      newSet.add(taskId);
    }
    setSelectedTasks(newSet);
  };

  const handleTaskUpdate = async (taskId: string, status: string) => {
    setLoading(true);
    try {
      await updateTaskAction({ taskId, status });
      await refresh();
      setToast({ message: "任务状态已更新", type: "success" });
    } catch (error) {
      setToast({ message: (error as Error).message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleAssignTask = async (taskId: string, userId: string) => {
    setLoading(true);
    try {
      await assignTaskAction({ taskId, userId });
      await refresh();
      setToast({ message: "任务已分配", type: "success" });
    } catch (error) {
      setToast({ message: (error as Error).message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleBatchStatusUpdate = async (status: string) => {
    if (selectedTasks().size === 0) return;
    
    setLoading(true);
    try {
      const taskIds = Array.from(selectedTasks());
      await batchUpdateTasks(taskIds, status as any);
      await refresh();
      setSelectedTasks(new Set());
      setBatchOperation(null);
      setShowBatchPanel(false);
      setToast({ message: `已批量更新 ${taskIds.length} 个任务状态`, type: "success" });
    } catch (error) {
      setToast({ message: (error as Error).message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleBatchAssign = async (userId: string) => {
    if (selectedTasks().size === 0) return;
    
    setLoading(true);
    try {
      const taskIds = Array.from(selectedTasks());
      await batchAssignTasks(taskIds, userId);
      await refresh();
      setSelectedTasks(new Set());
      setBatchOperation(null);
      setShowBatchPanel(false);
      setToast({ message: `已批量分配 ${taskIds.length} 个任务`, type: "success" });
    } catch (error) {
      setToast({ message: (error as Error).message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const getTaskStatusColor = (status: string) => {
    switch (status) {
      case "COMPLETED": return "bg-green-100 text-green-800";
      case "IN_PROGRESS": return "bg-blue-100 text-blue-800";
      case "PENDING": return "bg-gray-100 text-gray-800";
      case "SKIPPED": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case "COMPLETED": return "bg-green-100 text-green-800";
      case "IN_PRODUCTION": return "bg-blue-100 text-blue-800";
      case "PENDING": return "bg-gray-100 text-gray-800";
      case "READY": return "bg-purple-100 text-purple-800";
      case "DELIVERED": return "bg-indigo-100 text-indigo-800";
      case "CANCELLED": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div class="min-h-screen bg-gray-50">
      <header class="bg-white shadow-sm sticky top-0 z-10">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div class="flex items-center gap-3">
              <a href="/" class="text-gray-400 hover:text-gray-600">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                </svg>
              </a>
              <h1 class="text-xl font-bold text-gray-900">订单排产管理</h1>
              <Show when={selectedTasks().size > 0}>
                <span class="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                  已选择 {selectedTasks().size} 项
                </span>
              </Show>
            </div>
            <div class="flex items-center gap-2">
              <Show when={isAdmin() && selectedTasks().size > 0}>
                <button
                  onClick={() => setShowBatchPanel(true)}
                  class="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                >
                  批量操作
                </button>
              </Show>
              <button
                onClick={() => refresh()}
                disabled={loading()}
                class="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                刷新
              </button>
            </div>
          </div>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">全部订单</p>
            <p class="text-2xl font-bold text-gray-900">{stats().total}</p>
          </div>
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">待处理</p>
            <p class="text-2xl font-bold text-gray-600">{stats().pending}</p>
          </div>
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">生产中</p>
            <p class="text-2xl font-bold text-blue-600">{stats().inProduction}</p>
          </div>
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">待取货</p>
            <p class="text-2xl font-bold text-purple-600">{stats().ready}</p>
          </div>
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">进行中任务</p>
            <p class="text-2xl font-bold text-indigo-600">{stats().tasksInProgress}</p>
          </div>
          <div class="bg-white rounded-lg p-4 shadow-sm">
            <p class="text-sm text-gray-500">待分配任务</p>
            <p class="text-2xl font-bold text-yellow-600">{stats().tasksPending}</p>
          </div>
        </div>

        <Show when={isAdmin() && data()?.workload?.workers && (data()!.workload.workers as any[]).length > 0}>
          <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 class="text-lg font-semibold text-gray-900 mb-4">员工生产负载</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <For each={data()?.workload?.workers as any[]}>
                {(worker: any) => (
                  <div class="border border-gray-200 rounded-lg p-4">
                    <div class="flex items-center justify-between mb-3">
                      <div class="flex items-center gap-2">
                        <div class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span class="text-sm font-medium text-blue-600">{worker.name.charAt(0)}</span>
                        </div>
                        <div>
                          <p class="font-medium text-gray-900">{worker.name}</p>
                          <p class="text-xs text-gray-500">{worker.role === "ADMIN" ? "管理员" : "执行员"}</p>
                        </div>
                      </div>
                    </div>
                    <div class="flex gap-4">
                      <div>
                        <p class="text-xs text-gray-500">进行中</p>
                        <p class="text-lg font-semibold text-blue-600">{worker.inProgressCount}</p>
                      </div>
                      <div>
                        <p class="text-xs text-gray-500">待处理</p>
                        <p class="text-lg font-semibold text-yellow-600">{worker.pendingCount}</p>
                      </div>
                      <div>
                        <p class="text-xs text-gray-500">总负载</p>
                        <p class="text-lg font-semibold text-gray-900">{worker.inProgressCount + worker.pendingCount}</p>
                      </div>
                    </div>
                    <div class="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        class="h-full bg-blue-500 transition-all"
                        style={{ width: `${Math.min(100, (worker.inProgressCount / Math.max(1, worker.inProgressCount + worker.pendingCount)) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>

        <div class="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div class="flex flex-col md:flex-row gap-4">
            <div class="flex-1">
              <input
                type="text"
                placeholder="搜索订单号、订单标题或客户名称..."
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
              <option value="PENDING">待处理</option>
              <option value="IN_PRODUCTION">生产中</option>
              <option value="READY">待取货</option>
              <option value="COMPLETED">已完成</option>
            </select>
            <select
              value={sortBy()}
              onChange={(e) => setSortBy(e.target.value)}
              class="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="priority">按优先级</option>
              <option value="dueDate">按截止日期</option>
              <option value="createdAt">按创建时间</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder() === "asc" ? "desc" : "asc")}
              class="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              <svg class={`w-4 h-4 transition-transform ${sortOrder() === "asc" ? "" : "rotate-180"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7" />
              </svg>
              {sortOrder() === "asc" ? "升序" : "降序"}
            </button>
          </div>
        </div>

        <Show when={filteredOrders().length === 0} fallback={
          <div class="space-y-6">
            <For each={filteredOrders()}>
              {(order: any) => (
                <div class="bg-white rounded-lg shadow-sm overflow-hidden">
                  <div class="p-4 border-b border-gray-100 hover:bg-gray-50">
                    <div class="flex flex-col md:flex-row md:items-center gap-4">
                      <div class="flex-1">
                        <div class="flex items-center gap-3 mb-2">
                          <span class="font-mono text-sm text-gray-500">{order.orderNumber}</span>
                          <span class={`px-2 py-1 text-xs rounded-full ${getOrderStatusColor(order.status)}`}>
                            {OrderStatusLabels[order.status] || order.status}
                          </span>
                          {order.priority > 0 && (
                            <span class="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">
                              优先级 {order.priority}
                            </span>
                          )}
                        </div>
                        <h3 class="text-lg font-medium text-gray-900">{order.title}</h3>
                        <p class="text-sm text-gray-500">{order.customer.name} · {order.quantity}份 · ¥{order.totalPrice.toFixed(2)}</p>
                      </div>
                      <div class="flex items-center gap-4">
                        <div class="text-right">
                          <p class="text-xs text-gray-500">截止日期</p>
                          <p class="text-sm font-medium text-gray-900">{new Date(order.dueDate).toLocaleDateString()}</p>
                        </div>
                        <div class="text-right">
                          <p class="text-xs text-gray-500">工序进度</p>
                          <p class="text-sm font-medium text-gray-900">
                            {order.tasks.filter((t: any) => t.status === "COMPLETED").length}/{order.tasks.length}
                          </p>
                        </div>
                        <div class="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            class="h-full bg-green-500 transition-all"
                            style={{ width: `${(order.tasks.filter((t: any) => t.status === "COMPLETED").length / order.tasks.length) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="p-4">
                    <div class="flex items-center gap-2 mb-3">
                      <span class="text-sm font-medium text-gray-700">工序流程</span>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      <For each={order.tasks}>
                        {(task: any) => {
                          const canOperate = isAdmin() || task.assigneeId === data()?.user?.id;
                          
                          return (
                            <div 
                              class={`border rounded-lg p-3 transition-all ${selectedTasks().has(task.id) ? "border-blue-500 bg-blue-50" : "border-gray-200"} ${canOperate ? "" : "opacity-75"}`}
                            >
                              <div class="flex items-start gap-3">
                                <Show when={canOperate}>
                                  <input
                                    type="checkbox"
                                    checked={selectedTasks().has(task.id)}
                                    onChange={() => toggleTaskSelection(task.id)}
                                    class="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                  />
                                </Show>
                                <div class="flex-1 min-w-0">
                                  <div class="flex items-center justify-between mb-1">
                                    <span class="font-medium text-gray-900 truncate">
                                      {ProcessTypeLabels[task.processType] || task.processType}
                                    </span>
                                    <span class={`px-2 py-0.5 text-xs rounded-full whitespace-nowrap ${getTaskStatusColor(task.status)}`}>
                                      {TaskStatusLabels[task.status] || task.status}
                                    </span>
                                  </div>
                                  <p class="text-xs text-gray-500 mb-2">
                                    {task.assignee ? `执行人: ${task.assignee.name}` : "未分配"}
                                  </p>
                                  {task.estimatedTime > 0 && (
                                    <p class="text-xs text-gray-400">
                                      预计 {task.estimatedTime} 分钟
                                      {task.actualTime > 0 && ` · 实际 ${task.actualTime} 分钟`}
                                    </p>
                                  )}
                                  
                                  <Show when={canOperate && task.status !== "COMPLETED"}>
                                    <div class="mt-2 flex gap-2 flex-wrap">
                                      <Show when={task.status === "PENDING"}>
                                        <button
                                          onClick={() => handleTaskUpdate(task.id, "IN_PROGRESS")}
                                          disabled={loading()}
                                          class="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded hover:bg-blue-200 transition-colors"
                                        >
                                          开始
                                        </button>
                                      </Show>
                                      <Show when={task.status === "IN_PROGRESS"}>
                                        <button
                                          onClick={() => handleTaskUpdate(task.id, "COMPLETED")}
                                          disabled={loading()}
                                          class="px-2 py-1 bg-green-100 text-green-700 text-xs rounded hover:bg-green-200 transition-colors"
                                        >
                                          完成
                                        </button>
                                      </Show>
                                      <Show when={isAdmin() && !task.assigneeId}>
                                        <select
                                          onChange={(e) => {
                                            if (e.target.value) {
                                              handleAssignTask(task.id, e.target.value);
                                              e.target.value = "";
                                            }
                                          }}
                                          class="px-2 py-1 border border-gray-300 text-xs rounded"
                                          defaultValue=""
                                        >
                                          <option value="">分配给...</option>
                                          <For each={data()?.workload?.workers as any[]}>
                                            {(worker: any) => (
                                              <option value={worker.id}>{worker.name}</option>
                                            )}
                                          </For>
                                        </select>
                                      </Show>
                                    </div>
                                  </Show>
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      </For>
                    </div>
                  </div>
                </div>
              )}
            </For>
          </div>
        }>
          <div class="bg-white rounded-lg shadow-sm p-12 text-center">
            <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h3 class="text-lg font-medium text-gray-900 mb-2">暂无订单</h3>
            <p class="text-gray-500">没有找到符合条件的订单</p>
          </div>
        </Show>
      </main>

      <Show when={showBatchPanel()}>
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50">
          <div class="bg-white w-full max-w-lg rounded-t-2xl p-6">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-semibold">批量操作</h3>
              <button 
                onClick={() => {
                  setShowBatchPanel(false);
                  setBatchOperation(null);
                }}
                class="p-1 hover:bg-gray-100 rounded"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <Show when={!batchOperation()} fallback={
              <Show when={batchOperation() === "status"}>
                <div class="space-y-3">
                  <p class="text-sm text-gray-500 mb-4">已选择 {selectedTasks().size} 个任务，将批量更新为以下状态：</p>
                  <button
                    onClick={() => handleBatchStatusUpdate("PENDING")}
                    class="w-full px-4 py-3 text-left border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <span class="font-medium">待处理</span>
                  </button>
                  <button
                    onClick={() => handleBatchStatusUpdate("IN_PROGRESS")}
                    class="w-full px-4 py-3 text-left border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <span class="font-medium">进行中</span>
                  </button>
                  <button
                    onClick={() => handleBatchStatusUpdate("COMPLETED")}
                    class="w-full px-4 py-3 text-left border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <span class="font-medium">已完成</span>
                  </button>
                  <button
                    onClick={() => handleBatchStatusUpdate("SKIPPED")}
                    class="w-full px-4 py-3 text-left border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <span class="font-medium">已跳过</span>
                  </button>
                </div>
              </Show>
            }>
              <div class="space-y-3">
                <button
                  onClick={() => setBatchOperation("status")}
                  class="w-full px-4 py-3 text-left border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <svg class="w-5 h-5 text-gray-400 inline mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                  <span class="font-medium">批量更新状态</span>
                </button>
                <button
                  onClick={() => setBatchOperation("assign")}
                  class="w-full px-4 py-3 text-left border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <svg class="w-5 h-5 text-gray-400 inline mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                  <span class="font-medium">批量分配任务</span>
                </button>
              </div>
            </Show>

            <Show when={batchOperation() === "assign"}>
              <div class="space-y-3 mt-4">
                <p class="text-sm text-gray-500 mb-4">选择执行人：</p>
                <For each={data()?.workload?.workers as any[]}>
                  {(worker: any) => (
                    <button
                      onClick={() => handleBatchAssign(worker.id)}
                      class="w-full px-4 py-3 text-left border border-gray-200 rounded-lg hover:bg-gray-50"
                    >
                      <div class="flex items-center justify-between">
                        <div class="flex items-center gap-3">
                          <div class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span class="text-sm font-medium text-blue-600">{worker.name.charAt(0)}</span>
                          </div>
                          <div>
                            <p class="font-medium">{worker.name}</p>
                            <p class="text-xs text-gray-500">
                              当前负载: {worker.inProgressCount} 进行中, {worker.pendingCount} 待处理
                            </p>
                          </div>
                        </div>
                      </div>
                    </button>
                  )}
                </For>
              </div>
            </Show>

            <button
              onClick={() => {
                setShowBatchPanel(false);
                setBatchOperation(null);
              }}
              class="w-full mt-4 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            >
              取消
            </button>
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
