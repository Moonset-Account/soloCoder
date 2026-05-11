import { component$, useStore, useVisibleTask$ } from '@builder.io/qwik';
import { useNavigate } from '@builder.io/qwik-city';
import { useTasksLoader } from '~/routes/api/tasks/index.get';
import { useWorkstationsLoader } from '~/routes/api/workstations/index.get';
import { useWorkersLoader } from '~/routes/api/workers/index.get';
import type { User, TaskStatus, Workstation } from '~/lib/types';

export default component$(() => {
  const tasksData = useTasksLoader();
  const workstationsData = useWorkstationsLoader();
  const workersData = useWorkersLoader();
  const nav = useNavigate();

  const state = useStore<{
    currentUser: User | null;
  }>({
    currentUser: null,
  });

  useVisibleTask$(() => {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
      nav('/login');
    } else {
      state.currentUser = JSON.parse(userStr);
    }
  });

  const stats = tasksData.value.stats;
  const tasks = tasksData.value.tasks;
  const workstations = workstationsData.value.workstations;
  const workers = workersData.value.workers;

  const inProgressTasks = tasks.filter((t) => t.status === 'in_progress');
  const completedToday = tasks.filter((t) => t.status === 'completed');
  const queuedTasks = tasks.filter((t) => t.status === 'queued');
  const pendingTasks = tasks.filter((t) => t.status === 'pending');

  const getStatusColor = (status: TaskStatus) => {
    const colors: Record<TaskStatus, string> = {
      pending: 'bg-yellow-500',
      queued: 'bg-blue-500',
      in_progress: 'bg-purple-500',
      completed: 'bg-green-500',
      cancelled: 'bg-red-500',
    };
    return colors[status];
  };

  const getWorkstationStatusColor = (status: Workstation['status']) => {
    const colors: Record<Workstation['status'], string> = {
      idle: 'bg-green-100 text-green-800 border-green-200',
      busy: 'bg-purple-100 text-purple-800 border-purple-200',
      maintenance: 'bg-gray-100 text-gray-800 border-gray-200',
    };
    return colors[status];
  };

  const getWorkstationStatusLabel = (status: Workstation['status']) => {
    const labels: Record<Workstation['status'], string> = {
      idle: '空闲',
      busy: '使用中',
      maintenance: '维护中',
    };
    return labels[status];
  };

  const totalEstimatedTime = tasks.reduce((sum, t) => {
    if (t.status === 'in_progress' || t.status === 'queued') {
      return sum + t.estimated_duration;
    }
    return sum;
  }, 0);

  const completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">执行进度看板</h1>
          <p class="text-gray-600 text-sm mt-1">实时监控 · 异常处理 · 结果统计</p>
        </div>
        <div class="text-sm text-gray-500">
          最后更新: {new Date().toLocaleString('zh-CN')}
        </div>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white">
          <div class="flex items-center justify-between">
            <div>
              <div class="text-3xl font-bold">{stats.in_progress}</div>
              <div class="text-purple-100 text-sm mt-1">施工中</div>
            </div>
            <div class="text-4xl opacity-50">🔧</div>
          </div>
          <div class="mt-3 text-xs text-purple-100">
            预计剩余 {totalEstimatedTime} 分钟
          </div>
        </div>

        <div class="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-5 text-white">
          <div class="flex items-center justify-between">
            <div>
              <div class="text-3xl font-bold">{stats.queued}</div>
              <div class="text-blue-100 text-sm mt-1">排队等待</div>
            </div>
            <div class="text-4xl opacity-50">⏳</div>
          </div>
          <div class="mt-3 flex items-center space-x-1">
            <div class="flex-1 bg-blue-400/30 rounded-full h-2">
              <div 
                class="bg-white rounded-full h-2 transition-all"
                style={{ width: `${stats.total > 0 ? (stats.queued / stats.total) * 100 : 0}%` }}
              />
            </div>
            <span class="text-xs text-blue-100">
              {stats.total > 0 ? Math.round((stats.queued / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div class="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-5 text-white">
          <div class="flex items-center justify-between">
            <div>
              <div class="text-3xl font-bold">{stats.completed}</div>
              <div class="text-green-100 text-sm mt-1">今日完成</div>
            </div>
            <div class="text-4xl opacity-50">✅</div>
          </div>
          <div class="mt-3 flex items-center space-x-1">
            <div class="flex-1 bg-green-400/30 rounded-full h-2">
              <div 
                class="bg-white rounded-full h-2 transition-all"
                style={{ width: `${completionRate}%` }}
              />
            </div>
            <span class="text-xs text-green-100">{completionRate}%</span>
          </div>
        </div>

        <div class="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-5 text-white">
          <div class="flex items-center justify-between">
            <div>
              <div class="text-3xl font-bold">
                {workstations.filter((w) => w.status === 'idle').length}
              </div>
              <div class="text-orange-100 text-sm mt-1">空闲工位</div>
            </div>
            <div class="text-4xl opacity-50">🏭</div>
          </div>
          <div class="mt-3 text-xs text-orange-100">
            共 {workstations.length} 个工位
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div class="px-6 py-4 border-b bg-gray-50">
            <h2 class="font-semibold text-gray-900 flex items-center">
              <span class="w-2 h-2 bg-purple-500 rounded-full mr-2 animate-pulse"></span>
              实时施工进度
            </h2>
          </div>
          <div class="p-6">
            {inProgressTasks.length === 0 ? (
              <div class="text-center py-12 text-gray-400">
                <div class="text-4xl mb-2">🚗</div>
                <p>当前无施工任务</p>
              </div>
            ) : (
              <div class="space-y-4">
                {inProgressTasks.map((task) => {
                  const elapsed = task.started_at 
                    ? Math.floor((Date.now() - new Date(task.started_at).getTime()) / 1000 / 60)
                    : 0;
                  const progress = Math.min(100, Math.round((elapsed / task.estimated_duration) * 100));
                  const remaining = Math.max(0, task.estimated_duration - elapsed);

                  return (
                    <div key={task.id} class="bg-gray-50 rounded-lg p-4">
                      <div class="flex items-center justify-between mb-3">
                        <div class="flex items-center space-x-3">
                          <span class="font-mono font-bold text-lg">{task.license_plate}</span>
                          {task.priority >= 2 && (
                            <span class="px-2 py-0.5 text-xs bg-red-100 text-red-800 rounded">VIP</span>
                          )}
                        </div>
                        <span class="text-sm text-gray-500">
                          {task.worker_name || '未分配'}
                        </span>
                      </div>
                      <div class="text-sm text-gray-600 mb-3">
                        {task.member_name} · {task.service_type}
                      </div>
                      <div class="mb-2">
                        <div class="flex justify-between text-xs text-gray-500 mb-1">
                          <span>进度</span>
                          <span>{progress}% ({remaining}分钟剩余)</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            class={`h-2 rounded-full transition-all duration-500 ${
                              progress >= 80 ? 'bg-green-500' : 
                              progress >= 50 ? 'bg-blue-500' : 'bg-purple-500'
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                      <div class="flex items-center text-xs text-gray-400">
                        <span>开始于 {task.started_at ? new Date(task.started_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '-'}</span>
                        <span class="mx-2">·</span>
                        <span>预计 {task.estimated_duration} 分钟</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div class="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div class="px-6 py-4 border-b bg-gray-50">
            <h2 class="font-semibold text-gray-900 flex items-center">
              <span class="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
              工位状态
            </h2>
          </div>
          <div class="p-6">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {workstations.map((station) => {
                const currentTask = tasks.find((t) => t.id === station.current_task_id);
                
                return (
                  <div 
                    key={station.id}
                    class={`rounded-lg p-4 border ${getWorkstationStatusColor(station.status)}`}
                  >
                    <div class="flex items-center justify-between mb-2">
                      <div class="font-medium">{station.name}</div>
                      <span class="text-xs px-2 py-0.5 rounded-full bg-white/50">
                        {getWorkstationStatusLabel(station.status)}
                      </span>
                    </div>
                    <div class="text-sm opacity-75">{station.type}</div>
                    {currentTask && (
                      <div class="mt-3 pt-3 border-t border-current/20">
                        <div class="font-mono text-sm">{currentTask.license_plate}</div>
                        <div class="text-xs opacity-75">{currentTask.member_name}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div class="px-6 py-4 border-b bg-gray-50 flex items-center justify-between">
            <h2 class="font-semibold text-gray-900 flex items-center">
              <span class="w-2 h-2 bg-yellow-500 rounded-full mr-2"></span>
              排队队列
              <span class="ml-2 text-sm text-gray-500">({queuedTasks.length})</span>
            </h2>
          </div>
          <div class="max-h-[400px] overflow-y-auto">
            {queuedTasks.length === 0 ? (
              <div class="text-center py-12 text-gray-400">
                <div class="text-4xl mb-2">📋</div>
                <p>暂无排队任务</p>
              </div>
            ) : (
              <div class="divide-y">
                {queuedTasks
                  .sort((a, b) => {
                    if (a.priority !== b.priority) return b.priority - a.priority;
                    return a.queue_order - b.queue_order;
                  })
                  .map((task, index) => (
                    <div 
                      key={task.id}
                      class="p-4 hover:bg-gray-50 transition-colors"
                    >
                      <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-3">
                          <div class={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            index === 0 ? 'bg-yellow-100 text-yellow-800' :
                            index === 1 ? 'bg-gray-100 text-gray-800' :
                            index === 2 ? 'bg-orange-100 text-orange-800' :
                            'bg-gray-50 text-gray-600'
                          }`}>
                            {index + 1}
                          </div>
                          <div>
                            <div class="flex items-center space-x-2">
                              <span class="font-mono font-bold">{task.license_plate}</span>
                              {task.priority >= 2 && (
                                <span class="px-1.5 py-0.5 text-xs bg-red-100 text-red-800 rounded">VIP</span>
                              )}
                              {task.priority === 1 && (
                                <span class="px-1.5 py-0.5 text-xs bg-orange-100 text-orange-800 rounded">高优</span>
                              )}
                            </div>
                            <div class="text-xs text-gray-500">{task.member_name} · {task.service_type}</div>
                          </div>
                        </div>
                        <div class="text-right">
                          <div class="text-sm text-gray-900">{task.card_type}</div>
                          <div class="text-xs text-gray-400">{task.estimated_duration}分钟</div>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        <div class="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div class="px-6 py-4 border-b bg-gray-50 flex items-center justify-between">
            <h2 class="font-semibold text-gray-900 flex items-center">
              <span class="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
              今日完成
              <span class="ml-2 text-sm text-gray-500">({completedToday.length})</span>
            </h2>
          </div>
          <div class="max-h-[400px] overflow-y-auto">
            {completedToday.length === 0 ? (
              <div class="text-center py-12 text-gray-400">
                <div class="text-4xl mb-2">🏁</div>
                <p>今日暂无完成记录</p>
              </div>
            ) : (
              <div class="divide-y">
                {completedToday.slice(-10).reverse().map((task) => (
                  <div key={task.id} class="p-4 hover:bg-gray-50 transition-colors">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center space-x-3">
                        <div class="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                          <span class="text-green-600">✓</span>
                        </div>
                        <div>
                          <div class="font-mono font-bold text-sm">{task.license_plate}</div>
                          <div class="text-xs text-gray-500">{task.member_name} · {task.service_type}</div>
                        </div>
                      </div>
                      <div class="text-right">
                        <div class="text-xs text-gray-500">完成时间</div>
                        <div class="text-sm font-medium text-gray-900">
                          {task.completed_at ? new Date(task.completed_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '-'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div class="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div class="px-6 py-4 border-b bg-gray-50">
          <h2 class="font-semibold text-gray-900">按卡类型分布</h2>
        </div>
        <div class="p-6">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(stats.by_card_type).map(([type, count]) => {
              const percentage = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
              return (
                <div key={type} class="bg-gray-50 rounded-lg p-4 text-center">
                  <div class="text-2xl font-bold text-blue-600">{count}</div>
                  <div class="text-sm text-gray-600 mt-1">{type}</div>
                  <div class="text-xs text-gray-400 mt-1">{percentage}%</div>
                </div>
              );
            })}
            {Object.keys(stats.by_card_type).length === 0 && (
              <div class="col-span-full text-center py-8 text-gray-400">
                暂无数据
              </div>
            )}
          </div>
        </div>
      </div>

      <div class="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div class="px-6 py-4 border-b bg-gray-50">
          <h2 class="font-semibold text-gray-900">施工人员状态</h2>
        </div>
        <div class="p-6">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            {workers.map((worker) => {
              const assignedTasks = tasks.filter(
                (t) => t.assigned_worker_id === worker.id && t.status === 'in_progress'
              );
              const completedCount = tasks.filter(
                (t) => t.assigned_worker_id === worker.id && t.status === 'completed'
              ).length;

              return (
                <div key={worker.id} class="bg-gray-50 rounded-lg p-4">
                  <div class="flex items-center space-x-2 mb-2">
                    <div class={`w-3 h-3 rounded-full ${
                      assignedTasks.length > 0 ? 'bg-purple-500 animate-pulse' : 'bg-green-500'
                    }`}></div>
                    <span class="font-medium">{worker.name}</span>
                  </div>
                  <div class="text-xs text-gray-500">
                    {assignedTasks.length > 0 
                      ? `正在施工: ${assignedTasks[0].license_plate}`
                      : '空闲中'}
                  </div>
                  <div class="mt-2 text-sm">
                    <span class="text-gray-500">今日完成: </span>
                    <span class="font-medium text-green-600">{completedCount}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
});
