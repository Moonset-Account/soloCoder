import { For, Show, createSignal } from "solid-js";
import { createRouteData, useRouteData } from "solid-start/server";
import { getOrderById } from "~/server/api/orders";
import { OrderStatus, TaskStatus, ProcessType } from "@prisma/client";

interface OrderDrawerProps {
  orderId: string;
  onClose: () => void;
  isAdmin: boolean;
}

const ProcessTypeLabels: Record<ProcessType, string> = {
  DESIGN: "设计",
  PRINTING: "印刷",
  CUTTING: "裁切",
  BINDING: "装订",
  PACKAGING: "包装",
  QC: "质检",
};

const TaskStatusLabels: Record<TaskStatus, string> = {
  PENDING: "待处理",
  IN_PROGRESS: "进行中",
  COMPLETED: "已完成",
  SKIPPED: "已跳过",
};

const OrderStatusLabels: Record<OrderStatus, string> = {
  PENDING: "待处理",
  IN_PRODUCTION: "生产中",
  READY: "待取货",
  DELIVERED: "已交付",
  COMPLETED: "已完成",
  CANCELLED: "已取消",
};

export default function OrderDrawer({ orderId, onClose, isAdmin }: OrderDrawerProps) {
  const [activeTab, setActiveTab] = createSignal<"info" | "tasks" | "logs">("info");
  
  const orderData = createRouteData(
    async (key: string, { params }) => {
      return await getOrderById(key);
    },
    { key: () => orderId }
  );

  const getTaskStatusColor = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.COMPLETED: return "bg-green-100 text-green-800";
      case TaskStatus.IN_PROGRESS: return "bg-blue-100 text-blue-800";
      case TaskStatus.PENDING: return "bg-gray-100 text-gray-800";
      case TaskStatus.SKIPPED: return "bg-yellow-100 text-yellow-800";
    }
  };

  const getOrderStatusColor = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.COMPLETED: return "bg-green-100 text-green-800";
      case OrderStatus.IN_PRODUCTION: return "bg-blue-100 text-blue-800";
      case OrderStatus.PENDING: return "bg-gray-100 text-gray-800";
      case OrderStatus.READY: return "bg-purple-100 text-purple-800";
      case OrderStatus.DELIVERED: return "bg-indigo-100 text-indigo-800";
      case OrderStatus.CANCELLED: return "bg-red-100 text-red-800";
    }
  };

  return (
    <div class="fixed inset-0 z-50 flex justify-end">
      <div 
        class="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />
      <div class="relative w-full max-w-lg bg-white h-full shadow-xl overflow-y-auto">
        <div class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 z-10">
          <div class="flex items-center justify-between">
            <h2 class="text-xl font-bold text-gray-900">订单详情</h2>
            <button 
              onClick={onClose}
              class="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <Show when={orderData.loading} fallback={
          <Show when={orderData()} fallback={
            <div class="p-6 text-center">
              <p class="text-gray-500">加载失败，请重试</p>
            </div>
          }>
            <div class="px-6 py-4 border-b border-gray-100">
              <div class="flex items-center justify-between mb-2">
                <span class="font-mono text-gray-500">{orderData()?.orderNumber}</span>
                <span class={`px-2 py-1 text-xs rounded-full ${getOrderStatusColor(orderData()!.status)}`}>
                  {OrderStatusLabels[orderData()!.status]}
                </span>
              </div>
              <h3 class="text-lg font-semibold text-gray-900">{orderData()?.title}</h3>
            </div>

            <div class="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab("info")}
                class={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab() === "info" 
                    ? "border-blue-500 text-blue-600" 
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                基本信息
              </button>
              <button
                onClick={() => setActiveTab("tasks")}
                class={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab() === "tasks" 
                    ? "border-blue-500 text-blue-600" 
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                工序进度
              </button>
              <button
                onClick={() => setActiveTab("logs")}
                class={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab() === "logs" 
                    ? "border-blue-500 text-blue-600" 
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                操作日志
              </button>
            </div>

            <div class="p-6">
              <Show when={activeTab() === "info"}>
                <div class="space-y-4">
                  <div>
                    <h4 class="text-sm font-medium text-gray-500 mb-1">客户信息</h4>
                    <div class="bg-gray-50 rounded-lg p-4">
                      <p class="font-medium text-gray-900">{orderData()?.customer.name}</p>
                      <p class="text-sm text-gray-600">{orderData()?.customer.phone}</p>
                      {orderData()?.customer.email && (
                        <p class="text-sm text-gray-600">{orderData()?.customer.email}</p>
                      )}
                    </div>
                  </div>

                  <div class="grid grid-cols-2 gap-4">
                    <div>
                      <h4 class="text-sm font-medium text-gray-500 mb-1">数量</h4>
                      <p class="text-gray-900">{orderData()?.quantity} 份</p>
                    </div>
                    <div>
                      <h4 class="text-sm font-medium text-gray-500 mb-1">单价</h4>
                      <p class="text-gray-900">¥{orderData()?.unitPrice.toFixed(2)}</p>
                    </div>
                    <div>
                      <h4 class="text-sm font-medium text-gray-500 mb-1">总价</h4>
                      <p class="text-lg font-semibold text-gray-900">¥{orderData()?.totalPrice.toFixed(2)}</p>
                    </div>
                    <div>
                      <h4 class="text-sm font-medium text-gray-500 mb-1">优先级</h4>
                      <p class="text-gray-900">
                        {orderData()?.priority === 0 ? "普通" : 
                         orderData()?.priority === 1 ? "加急" : 
                         `紧急 (${orderData()?.priority})`}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 class="text-sm font-medium text-gray-500 mb-1">截止日期</h4>
                    <p class="text-gray-900">
                      {new Date(orderData()!.dueDate).toLocaleDateString('zh-CN', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>

                  {orderData()?.description && (
                    <div>
                      <h4 class="text-sm font-medium text-gray-500 mb-1">描述</h4>
                      <p class="text-gray-700">{orderData()?.description}</p>
                    </div>
                  )}

                  {orderData()?.specifications && (
                    <div>
                      <h4 class="text-sm font-medium text-gray-500 mb-1">规格要求</h4>
                      <p class="text-gray-700">{orderData()?.specifications}</p>
                    </div>
                  )}

                  {orderData()?.pickupInfo && (
                    <div>
                      <h4 class="text-sm font-medium text-gray-500 mb-2">取货信息</h4>
                      <div class="bg-purple-50 rounded-lg p-4">
                        <div class="flex items-center justify-between mb-2">
                          <span class="text-sm text-gray-600">取货码</span>
                          <span class="font-mono font-bold text-purple-700">{orderData()?.pickupInfo.pickupCode}</span>
                        </div>
                        {orderData()?.pickupInfo.notifiedAt && (
                          <p class="text-xs text-gray-500">
                            通知时间: {new Date(orderData()!.pickupInfo!.notifiedAt!).toLocaleString('zh-CN')}
                          </p>
                        )}
                        {orderData()?.pickupInfo.pickedUpAt && (
                          <p class="text-xs text-gray-500">
                            取货时间: {new Date(orderData()!.pickupInfo!.pickedUpAt!).toLocaleString('zh-CN')}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </Show>

              <Show when={activeTab() === "tasks"}>
                <div class="space-y-3">
                  <For each={orderData()?.tasks}>
                    {(task, index) => (
                      <div class="border border-gray-200 rounded-lg p-4">
                        <div class="flex items-start justify-between mb-2">
                          <div class="flex items-center gap-2">
                            <div class={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                              task.status === TaskStatus.COMPLETED ? "bg-green-100 text-green-700" :
                              task.status === TaskStatus.IN_PROGRESS ? "bg-blue-100 text-blue-700" :
                              "bg-gray-100 text-gray-600"
                            }`}>
                              {index() + 1}
                            </div>
                            <span class="font-medium text-gray-900">{ProcessTypeLabels[task.processType]}</span>
                          </div>
                          <span class={`px-2 py-0.5 text-xs rounded-full ${getTaskStatusColor(task.status)}`}>
                            {TaskStatusLabels[task.status]}
                          </span>
                        </div>
                        
                        <div class="ml-8 space-y-1 text-sm text-gray-600">
                          {task.assignee && (
                            <p>执行人: {task.assignee.name}</p>
                          )}
                          {task.estimatedTime > 0 && (
                            <p>预计时间: {task.estimatedTime} 分钟</p>
                          )}
                          {task.actualTime > 0 && (
                            <p>实际时间: {task.actualTime} 分钟</p>
                          )}
                          {task.startedAt && (
                            <p>开始时间: {new Date(task.startedAt).toLocaleString('zh-CN')}</p>
                          )}
                          {task.completedAt && (
                            <p>完成时间: {new Date(task.completedAt).toLocaleString('zh-CN')}</p>
                          )}
                          {task.notes && (
                            <p class="text-gray-500 italic">备注: {task.notes}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </For>
                </div>
              </Show>

              <Show when={activeTab() === "logs"}>
                <Show when={orderData()?.processLogs && orderData()!.processLogs.length > 0} fallback={
                  <div class="text-center py-8">
                    <p class="text-gray-500">暂无操作记录</p>
                  </div>
                }>
                  <div class="space-y-4">
                    <For each={orderData()?.processLogs}>
                      {(log) => (
                        <div class="flex gap-4">
                          <div class="flex flex-col items-center">
                            <div class="w-3 h-3 bg-blue-500 rounded-full" />
                            <div class="w-0.5 h-full bg-gray-200" />
                          </div>
                          <div class="flex-1 pb-4">
                            <div class="flex items-center gap-2 mb-1">
                              <span class="font-medium text-gray-900">{ProcessTypeLabels[log.taskType]}</span>
                              <span class="text-xs text-gray-400">
                                {new Date(log.createdAt).toLocaleString('zh-CN')}
                              </span>
                            </div>
                            <p class="text-sm text-gray-700">{log.action}</p>
                            <p class="text-xs text-gray-500 mt-1">操作人: {log.operator}</p>
                            {log.notes && (
                              <p class="text-xs text-gray-500 mt-1">备注: {log.notes}</p>
                            )}
                          </div>
                        </div>
                      )}
                    </For>
                  </div>
                </Show>
              </Show>
            </div>
          </Show>
        }>
          <div class="p-8 text-center">
            <div class="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p class="text-gray-500">加载中...</p>
          </div>
        </Show>
      </div>
    </div>
  );
}
