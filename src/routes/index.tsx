import { component$, useStore, useVisibleTask$, $, QRL } from '@builder.io/qwik';
import { useNavigate } from '@builder.io/qwik-city';
import { useTasksLoader, useBulkUpdateAction } from '~/routes/api/tasks/index.get';
import { useCreateTaskAction } from '~/routes/api/tasks/create/index.post';
import { useMembersLoader } from '~/routes/api/members/index.get';
import { useWorkersLoader } from '~/routes/api/workers/index.get';
import type { TaskWithDetails, TaskStatus, User } from '~/lib/types';

interface PageState {
  currentUser: User | null;
  selectedStatus: TaskStatus | 'all';
  selectedTasks: number[];
  showCreateModal: boolean;
  showDetailDrawer: boolean;
  selectedTask: TaskWithDetails | null;
  filterCardType: string;
  searchText: string;
}

export default component$(() => {
  const tasksData = useTasksLoader();
  const membersData = useMembersLoader();
  const workersData = useWorkersLoader();
  const bulkAction = useBulkUpdateAction();
  const createAction = useCreateTaskAction();
  const nav = useNavigate();

  const state = useStore<PageState>({
    currentUser: null,
    selectedStatus: 'all',
    selectedTasks: [],
    showCreateModal: false,
    showDetailDrawer: false,
    selectedTask: null,
    filterCardType: 'all',
    searchText: '',
  });

  useVisibleTask$(() => {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
      nav('/login');
    } else {
      state.currentUser = JSON.parse(userStr);
    }
  });

  const isAdmin = state.currentUser?.role === 'admin';

  const filteredTasks = tasksData.value.tasks.filter((task) => {
    const matchesStatus = state.selectedStatus === 'all' || task.status === state.selectedStatus;
    const matchesCardType = state.filterCardType === 'all' || task.card_type === state.filterCardType;
    const matchesSearch = !state.searchText || 
      task.license_plate.toLowerCase().includes(state.searchText.toLowerCase()) ||
      task.member_name.toLowerCase().includes(state.searchText.toLowerCase());
    
    return matchesStatus && matchesCardType && matchesSearch;
  });

  const tasksByStatus = {
    pending: filteredTasks.filter((t) => t.status === 'pending'),
    queued: filteredTasks.filter((t) => t.status === 'queued'),
    in_progress: filteredTasks.filter((t) => t.status === 'in_progress'),
    completed: filteredTasks.filter((t) => t.status === 'completed'),
  };

  const toggleTaskSelection = $((taskId: number) => {
    const index = state.selectedTasks.indexOf(taskId);
    if (index > -1) {
      state.selectedTasks.splice(index, 1);
    } else {
      state.selectedTasks.push(taskId);
    }
  });

  const selectAll = $(() => {
    if (state.selectedTasks.length === filteredTasks.length) {
      state.selectedTasks = [];
    } else {
      state.selectedTasks = filteredTasks.map((t) => t.id);
    }
  });

  const getStatusBadge = (status: TaskStatus) => {
    const configs: Record<TaskStatus, { bg: string; text: string; label: string }> = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: '待审核' },
      queued: { bg: 'bg-blue-100', text: 'text-blue-800', label: '排队中' },
      in_progress: { bg: 'bg-purple-100', text: 'text-purple-800', label: '施工中' },
      completed: { bg: 'bg-green-100', text: 'text-green-800', label: '已完成' },
      cancelled: { bg: 'bg-red-100', text: 'text-red-800', label: '已取消' },
    };
    const config = configs[status];
    return (
      <span class={`px-2 py-1 text-xs font-medium rounded-full ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  const getPriorityBadge = (priority: number) => {
    if (priority >= 2) {
      return <span class="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">VIP</span>;
    } else if (priority >= 1) {
      return <span class="px-2 py-1 text-xs font-medium rounded-full bg-orange-100 text-orange-800">高优</span>;
    }
    return null;
  };

  const TaskCard = component$(({ task }: { task: TaskWithDetails }) => {
    const isSelected = state.selectedTasks.includes(task.id);
    
    return (
      <div 
        class={`bg-white rounded-lg shadow-sm border p-4 hover:shadow-md transition-shadow cursor-pointer ${
          isSelected ? 'ring-2 ring-blue-500' : ''
        }`}
        onClick$={() => {
          state.selectedTask = task;
          state.showDetailDrawer = true;
        }}
      >
        <div class="flex items-start justify-between mb-3">
          <div class="flex items-center space-x-2">
            {isAdmin && (
              <input
                type="checkbox"
                checked={isSelected}
                onClick$={(e) => {
                  e.stopPropagation();
                  toggleTaskSelection(task.id);
                }}
                class="w-4 h-4 text-blue-600 rounded"
              />
            )}
            <span class="font-mono font-bold text-lg">{task.license_plate}</span>
            {getPriorityBadge(task.priority)}
          </div>
          {getStatusBadge(task.status)}
        </div>
        
        <div class="space-y-2 text-sm text-gray-600">
          <div class="flex justify-between">
            <span>车主：</span>
            <span class="font-medium text-gray-900">{task.member_name}</span>
          </div>
          <div class="flex justify-between">
            <span>服务：</span>
            <span class="font-medium text-gray-900">{task.service_type}</span>
          </div>
          <div class="flex justify-between">
            <span>卡类型：</span>
            <span class="font-medium text-blue-600">{task.card_type}</span>
          </div>
          {task.queue_order > 0 && task.status === 'queued' && (
            <div class="flex justify-between">
              <span>排队位置：</span>
              <span class="font-medium text-orange-600">第 {task.queue_order} 位</span>
            </div>
          )}
          {task.worker_name && (
            <div class="flex justify-between">
              <span>施工员：</span>
              <span class="font-medium text-gray-900">{task.worker_name}</span>
            </div>
          )}
        </div>
        
        {task.notes && (
          <div class="mt-3 pt-3 border-t text-sm text-gray-500">
            <span class="text-gray-400">备注：</span>{task.notes}
          </div>
        )}
        
        <div class="mt-3 pt-3 border-t flex items-center justify-between text-xs text-gray-400">
          <span>创建于 {new Date(task.created_at).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
          <span>{task.estimated_duration}分钟</span>
        </div>
      </div>
    );
  });

  return (
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">任务管理</h1>
          <p class="text-gray-600 text-sm mt-1">任务池 · 排队队列 · 状态流转</p>
        </div>
        <div class="flex flex-wrap gap-2">
          {isAdmin && (
            <button
              onClick$={() => (state.showCreateModal = true)}
              class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <span>+</span>
              <span>新建任务</span>
            </button>
          )}
        </div>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div class="bg-white rounded-lg p-4 shadow-sm border">
          <div class="text-2xl font-bold text-gray-900">{tasksData.value.stats.total}</div>
          <div class="text-sm text-gray-500">今日总单</div>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-sm border">
          <div class="text-2xl font-bold text-purple-600">{tasksData.value.stats.in_progress}</div>
          <div class="text-sm text-gray-500">施工中</div>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-sm border">
          <div class="text-2xl font-bold text-blue-600">{tasksData.value.stats.queued}</div>
          <div class="text-sm text-gray-500">排队中</div>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-sm border">
          <div class="text-2xl font-bold text-green-600">{tasksData.value.stats.completed}</div>
          <div class="text-sm text-gray-500">已完成</div>
        </div>
        <div class="bg-white rounded-lg p-4 shadow-sm border">
          <div class="text-2xl font-bold text-red-600">{tasksData.value.stats.cancelled}</div>
          <div class="text-sm text-gray-500">已取消</div>
        </div>
      </div>

      <div class="bg-white rounded-lg p-4 shadow-sm border">
        <div class="flex flex-col sm:flex-row gap-4">
          <div class="flex-1">
            <input
              type="text"
              placeholder="搜索车牌号或车主姓名..."
              value={state.searchText}
              onInput$={(e) => (state.searchText = (e.target as HTMLInputElement).value)}
              class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div class="flex flex-wrap gap-2">
            <select
              value={state.selectedStatus}
              onChange$={(e) => (state.selectedStatus = (e.target as HTMLSelectElement).value as TaskStatus | 'all')}
              class="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">全部状态</option>
              <option value="pending">待审核</option>
              <option value="queued">排队中</option>
              <option value="in_progress">施工中</option>
              <option value="completed">已完成</option>
              <option value="cancelled">已取消</option>
            </select>
            <select
              value={state.filterCardType}
              onChange$={(e) => (state.filterCardType = (e.target as HTMLSelectElement).value)}
              class="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">全部卡类型</option>
              <option value="月卡">月卡</option>
              <option value="季卡">季卡</option>
              <option value="年卡">年卡</option>
              <option value="次卡">次卡</option>
            </select>
          </div>
        </div>
      </div>

      {isAdmin && state.selectedTasks.length > 0 && (
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <span class="text-blue-800 font-medium">
              已选择 {state.selectedTasks.length} 个任务
            </span>
            <div class="flex flex-wrap gap-2">
              <button
                onClick$={async () => {
                  await bulkAction.submit({
                    taskIds: JSON.stringify(state.selectedTasks),
                    status: 'queued',
                    userId: state.currentUser?.id?.toString(),
                  });
                  state.selectedTasks = [];
                  nav('/');
                }}
                class="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
              >
                加入排队
              </button>
              <button
                onClick$={async () => {
                  await bulkAction.submit({
                    taskIds: JSON.stringify(state.selectedTasks),
                    status: 'cancelled',
                    userId: state.currentUser?.id?.toString(),
                  });
                  state.selectedTasks = [];
                  nav('/');
                }}
                class="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
              >
                批量取消
              </button>
              <button
                onClick$={() => (state.selectedTasks = [])}
                class="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
              >
                取消选择
              </button>
            </div>
          </div>
        </div>
      )}

      <div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
        {state.selectedStatus === 'all' || state.selectedStatus === 'pending' ? (
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="font-semibold text-gray-700 flex items-center">
                <span class="w-3 h-3 bg-yellow-500 rounded-full mr-2"></span>
                待审核
                <span class="ml-2 text-sm text-gray-500">({tasksByStatus.pending.length})</span>
              </h2>
            </div>
            <div class="space-y-3">
              {tasksByStatus.pending.length === 0 ? (
                <div class="bg-gray-50 rounded-lg p-8 text-center text-gray-400">
                  暂无待审核任务
                </div>
              ) : (
                tasksByStatus.pending.map((task) => <TaskCard key={task.id} task={task} />)
              )}
            </div>
          </div>
        ) : null}

        {state.selectedStatus === 'all' || state.selectedStatus === 'queued' ? (
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="font-semibold text-gray-700 flex items-center">
                <span class="w-3 h-3 bg-blue-500 rounded-full mr-2"></span>
                排队中
                <span class="ml-2 text-sm text-gray-500">({tasksByStatus.queued.length})</span>
              </h2>
            </div>
            <div class="space-y-3">
              {tasksByStatus.queued.length === 0 ? (
                <div class="bg-gray-50 rounded-lg p-8 text-center text-gray-400">
                  暂无排队任务
                </div>
              ) : (
                tasksByStatus.queued
                  .sort((a, b) => {
                    if (a.priority !== b.priority) return b.priority - a.priority;
                    return a.queue_order - b.queue_order;
                  })
                  .map((task) => <TaskCard key={task.id} task={task} />)
              )}
            </div>
          </div>
        ) : null}

        {state.selectedStatus === 'all' || state.selectedStatus === 'in_progress' ? (
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="font-semibold text-gray-700 flex items-center">
                <span class="w-3 h-3 bg-purple-500 rounded-full mr-2 animate-pulse"></span>
                施工中
                <span class="ml-2 text-sm text-gray-500">({tasksByStatus.in_progress.length})</span>
              </h2>
            </div>
            <div class="space-y-3">
              {tasksByStatus.in_progress.length === 0 ? (
                <div class="bg-gray-50 rounded-lg p-8 text-center text-gray-400">
                  暂无施工任务
                </div>
              ) : (
                tasksByStatus.in_progress.map((task) => <TaskCard key={task.id} task={task} />)
              )}
            </div>
          </div>
        ) : null}

        {state.selectedStatus === 'all' || state.selectedStatus === 'completed' ? (
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <h2 class="font-semibold text-gray-700 flex items-center">
                <span class="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
                已完成
                <span class="ml-2 text-sm text-gray-500">({tasksByStatus.completed.length})</span>
              </h2>
            </div>
            <div class="space-y-3 max-h-[600px] overflow-y-auto">
              {tasksByStatus.completed.length === 0 ? (
                <div class="bg-gray-50 rounded-lg p-8 text-center text-gray-400">
                  暂无已完成任务
                </div>
              ) : (
                tasksByStatus.completed.map((task) => <TaskCard key={task.id} task={task} />)
              )}
            </div>
          </div>
        ) : null}
      </div>

      {state.showCreateModal && (
        <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div class="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div class="p-6 border-b">
              <div class="flex items-center justify-between">
                <h2 class="text-xl font-bold">新建任务</h2>
                <button
                  onClick$={() => (state.showCreateModal = false)}
                  class="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
            </div>
            <form
              onSubmit$={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.target as HTMLFormElement);
                await createAction.submit(formData);
                if (createAction.value?.success) {
                  state.showCreateModal = false;
                  nav('/');
                }
              }}
              class="p-6 space-y-4"
            >
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">选择会员</label>
                <select
                  name="member_id"
                  required
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">请选择会员</option>
                  {membersData.value.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.license_plate} - {member.name} ({member.card_type}, 剩余{member.remaining_uses}次)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">服务类型</label>
                <select
                  name="service_type"
                  required
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">请选择服务</option>
                  <option value="普洗">普洗 (15分钟)</option>
                  <option value="精洗">精洗 (30分钟)</option>
                  <option value="精洗+打蜡">精洗+打蜡 (60分钟)</option>
                  <option value="内饰清洁">内饰清洁 (45分钟)</option>
                  <option value="全车美容">全车美容 (90分钟)</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">优先级</label>
                <select
                  name="priority"
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="0">普通</option>
                  <option value="1">高优先级</option>
                  <option value="2">VIP</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">预计时长（分钟）</label>
                <input
                  type="number"
                  name="estimated_duration"
                  default={30}
                  min={5}
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">备注</label>
                <textarea
                  name="notes"
                  rows={3}
                  placeholder="特殊要求等..."
                  class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>
              {createAction.value?.error && (
                <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {createAction.value.error}
                </div>
              )}
              <div class="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick$={() => (state.showCreateModal = false)}
                  class="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={createAction.isRunning}
                  class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {createAction.isRunning ? '创建中...' : '创建任务'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {state.showDetailDrawer && state.selectedTask && (
        <TaskDetailDrawer 
          task={state.selectedTask} 
          currentUser={state.currentUser}
          onClose$={() => {
            state.showDetailDrawer = false;
            state.selectedTask = null;
          }}
        />
      )}
    </div>
  );
});

const TaskDetailDrawer = component$<{
  task: TaskWithDetails;
  currentUser: User | null;
  onClose$: QRL<() => void>;
}>(({ task, currentUser, onClose$ }) => {
  const nav = useNavigate();
  const { useUpdateStatusAction, useUpdatePriorityAction, useReorderAction, useAssignWorkstationAction } = 
    (await import('~/routes/api/tasks/[id]/index.get')) as any;
  
  const updateStatusAction = useUpdateStatusAction();
  const updatePriorityAction = useUpdatePriorityAction();
  const reorderAction = useReorderAction();
  const assignAction = useAssignWorkstationAction();
  
  const isAdmin = currentUser?.role === 'admin';
  const isWorker = currentUser?.role === 'worker';

  const getAvailableActions = () => {
    const actions: { status: TaskStatus; label: string; class: string }[] = [];
    
    switch (task.status) {
      case 'pending':
        actions.push({ status: 'queued', label: '加入排队', class: 'bg-blue-600 hover:bg-blue-700' });
        actions.push({ status: 'cancelled', label: '取消', class: 'bg-red-600 hover:bg-red-700' });
        break;
      case 'queued':
        actions.push({ status: 'in_progress', label: '开始施工', class: 'bg-purple-600 hover:bg-purple-700' });
        actions.push({ status: 'cancelled', label: '取消排队', class: 'bg-red-600 hover:bg-red-700' });
        break;
      case 'in_progress':
        actions.push({ status: 'completed', label: '完成施工', class: 'bg-green-600 hover:bg-green-700' });
        break;
    }
    
    return actions;
  };

  const actions = getAvailableActions();

  return (
    <div class="fixed inset-0 z-50 flex">
      <div 
        class="flex-1 bg-black/50"
        onClick$={onClose$}
      />
      <div class="w-full max-w-md bg-white shadow-2xl animate-slide-in overflow-y-auto">
        <div class="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 class="text-lg font-bold">任务详情</h2>
          <button
            onClick$={onClose$}
            class="text-gray-400 hover:text-gray-600 text-xl"
          >
            ✕
          </button>
        </div>
        
        <div class="p-6 space-y-6">
          <div class="flex items-center justify-between">
            <span class="text-2xl font-mono font-bold">{task.license_plate}</span>
            {task.priority >= 2 && (
              <span class="px-3 py-1 text-sm font-medium rounded-full bg-red-100 text-red-800">VIP</span>
            )}
          </div>
          
          <div class="grid grid-cols-2 gap-4">
            <div class="bg-gray-50 rounded-lg p-3">
              <div class="text-xs text-gray-500">车主</div>
              <div class="font-medium">{task.member_name}</div>
            </div>
            <div class="bg-gray-50 rounded-lg p-3">
              <div class="text-xs text-gray-500">联系电话</div>
              <div class="font-medium">{task.member_phone}</div>
            </div>
            <div class="bg-gray-50 rounded-lg p-3">
              <div class="text-xs text-gray-500">卡类型</div>
              <div class="font-medium text-blue-600">{task.card_type}</div>
            </div>
            <div class="bg-gray-50 rounded-lg p-3">
              <div class="text-xs text-gray-500">服务类型</div>
              <div class="font-medium">{task.service_type}</div>
            </div>
          </div>
          
          <div class="space-y-3">
            <div class="flex justify-between text-sm">
              <span class="text-gray-500">当前状态</span>
              <span class="font-medium">
                {task.status === 'pending' && '待审核'}
                {task.status === 'queued' && '排队中'}
                {task.status === 'in_progress' && '施工中'}
                {task.status === 'completed' && '已完成'}
                {task.status === 'cancelled' && '已取消'}
              </span>
            </div>
            {task.queue_order > 0 && (
              <div class="flex justify-between text-sm">
                <span class="text-gray-500">排队位置</span>
                <span class="font-medium text-orange-600">第 {task.queue_order} 位</span>
              </div>
            )}
            <div class="flex justify-between text-sm">
              <span class="text-gray-500">预计时长</span>
              <span class="font-medium">{task.estimated_duration} 分钟</span>
            </div>
            {task.worker_name && (
              <div class="flex justify-between text-sm">
                <span class="text-gray-500">施工员</span>
                <span class="font-medium">{task.worker_name}</span>
              </div>
            )}
            {task.workstation_name && (
              <div class="flex justify-between text-sm">
                <span class="text-gray-500">工位</span>
                <span class="font-medium">{task.workstation_name}</span>
              </div>
            )}
          </div>
          
          <div class="space-y-2 text-sm">
            <div class="text-gray-500">时间线</div>
            <div class="space-y-2">
              <div class="flex items-start">
                <span class="w-2 h-2 bg-blue-500 rounded-full mt-1.5 mr-3"></span>
                <div>
                  <div class="font-medium">创建</div>
                  <div class="text-gray-400 text-xs">{new Date(task.created_at).toLocaleString('zh-CN')}</div>
                </div>
              </div>
              {task.started_at && (
                <div class="flex items-start">
                  <span class="w-2 h-2 bg-purple-500 rounded-full mt-1.5 mr-3"></span>
                  <div>
                    <div class="font-medium">开始施工</div>
                    <div class="text-gray-400 text-xs">{new Date(task.started_at).toLocaleString('zh-CN')}</div>
                  </div>
                </div>
              )}
              {task.completed_at && (
                <div class="flex items-start">
                  <span class="w-2 h-2 bg-green-500 rounded-full mt-1.5 mr-3"></span>
                  <div>
                    <div class="font-medium">完成</div>
                    <div class="text-gray-400 text-xs">{new Date(task.completed_at).toLocaleString('zh-CN')}</div>
                  </div>
                </div>
              )}
              {task.cancelled_at && (
                <div class="flex items-start">
                  <span class="w-2 h-2 bg-red-500 rounded-full mt-1.5 mr-3"></span>
                  <div>
                    <div class="font-medium">取消</div>
                    <div class="text-gray-400 text-xs">{new Date(task.cancelled_at).toLocaleString('zh-CN')}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {task.notes && (
            <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div class="text-sm font-medium text-yellow-800 mb-1">备注</div>
              <div class="text-sm text-yellow-700">{task.notes}</div>
            </div>
          )}
          
          {(isAdmin || isWorker) && actions.length > 0 && (
            <div class="space-y-3 pt-4 border-t">
              <div class="text-sm font-medium text-gray-700">操作</div>
              <div class="grid grid-cols-2 gap-3">
                {actions.map((action) => (
                  <button
                    key={action.status}
                    onClick$={async () => {
                      await updateStatusAction.submit({
                        taskId: task.id.toString(),
                        status: action.status,
                        userId: currentUser?.id?.toString(),
                      });
                      onClose$();
                      nav('/');
                    }}
                    class={`px-4 py-2 text-white rounded-lg font-medium ${action.class}`}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          
          {isAdmin && task.status === 'queued' && (
            <div class="space-y-3 pt-4 border-t">
              <div class="text-sm font-medium text-gray-700">调整优先级</div>
              <div class="flex space-x-2">
                <button
                  onClick$={async () => {
                    await updatePriorityAction.submit({
                      taskId: task.id.toString(),
                      priority: '0',
                    });
                    onClose$();
                    nav('/');
                  }}
                  class={`flex-1 px-3 py-2 rounded-lg text-sm ${task.priority === 0 ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'}`}
                >
                  普通
                </button>
                <button
                  onClick$={async () => {
                    await updatePriorityAction.submit({
                      taskId: task.id.toString(),
                      priority: '1',
                    });
                    onClose$();
                    nav('/');
                  }}
                  class={`flex-1 px-3 py-2 rounded-lg text-sm ${task.priority === 1 ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-700'}`}
                >
                  高优
                </button>
                <button
                  onClick$={async () => {
                    await updatePriorityAction.submit({
                      taskId: task.id.toString(),
                      priority: '2',
                    });
                    onClose$();
                    nav('/');
                  }}
                  class={`flex-1 px-3 py-2 rounded-lg text-sm ${task.priority === 2 ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700'}`}
                >
                  VIP
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
