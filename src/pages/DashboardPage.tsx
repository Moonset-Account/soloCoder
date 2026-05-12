import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import type { Task } from '../lib/types'
import { getTasks, getStatistics, getMachines } from '../lib/api'
import { cn, statusColors, statusLabels, machineStatusColors, machineStatusLabels, formatDate } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Drawer } from '../components/ui/Drawer'
import { Search, Eye } from 'lucide-react'

export function DashboardPage() {
  const [tasks, setTasks] = useState<(Task & { material?: any; machine?: any; assignedTo?: any })[]>([])
  const [machines, setMachines] = useState<any[]>([])
  const [statistics, setStatistics] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    const [tasksRes, statsRes, machinesRes] = await Promise.all([
      getTasks(),
      getStatistics(),
      getMachines(),
    ])
    if (tasksRes.success && tasksRes.data) {
      setTasks(tasksRes.data)
    }
    if (statsRes.success && statsRes.data) {
      setStatistics(statsRes.data)
    }
    if (machinesRes.success && machinesRes.data) {
      setMachines(machinesRes.data)
    }
    setLoading(false)
  }

  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED')
  const errorTasks = tasks.filter((t) => t.status === 'ERROR')

  const statusChartData = statistics?.statusCounts?.map((item: any) => ({
    name: statusLabels[item.status as keyof typeof statusLabels] || item.status,
    value: item._count,
  })) || []

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#6366f1', '#ef4444']

  const filteredHistory = tasks.filter((task) => {
    if (filterStatus !== 'all' && task.status !== filterStatus) return false
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return (
        task.taskNumber.toLowerCase().includes(query) ||
        task.customerName.toLowerCase().includes(query)
      )
    }
    return true
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-6">
          <p className="text-sm text-gray-500 mb-1">今日任务</p>
          <p className="text-3xl font-bold text-gray-900">{statistics?.todayTasks || 0}</p>
        </div>
        <div className="bg-white rounded-xl border p-6">
          <p className="text-sm text-gray-500 mb-1">已完成</p>
          <p className="text-3xl font-bold text-green-600">{completedTasks.length}</p>
        </div>
        <div className="bg-white rounded-xl border p-6">
          <p className="text-sm text-gray-500 mb-1">进行中</p>
          <p className="text-3xl font-bold text-blue-600">
            {tasks.filter((t) => ['PRINTING', 'QUALITY_CHECK'].includes(t.status)).length}
          </p>
        </div>
        <div className="bg-white rounded-xl border p-6">
          <p className="text-sm text-gray-500 mb-1">异常任务</p>
          <p className="text-3xl font-bold text-red-600">{errorTasks.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold text-gray-900 mb-4">任务状态分布</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {statusChartData.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-3 mt-4 justify-center">
            {statusChartData.map((item: any, index: number) => (
              <div key={item.name} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="text-sm text-gray-600">{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h3 className="font-semibold text-gray-900 mb-4">材料剩余预估</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statistics?.materials || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="totalLength" name="总长度" fill="#e5e7eb" />
                <Bar dataKey="usedLength" name="已使用" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border p-6">
        <h3 className="font-semibold text-gray-900 mb-4">设备状态</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {machines.map((machine) => (
            <div key={machine.id} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-900">{machine.name}</h4>
                <span className={cn('badge', machineStatusColors[machine.status])}>
                  {machineStatusLabels[machine.status]}
                </span>
              </div>
              <p className="text-sm text-gray-500">型号: {machine.model}</p>
              <p className="text-sm text-gray-500">最大宽幅: {machine.maxWidth}m</p>
              {machine.currentTask && (
                <p className="text-sm text-primary-600 mt-2">
                  当前任务: {machine.currentTask.taskNumber}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <h3 className="font-semibold text-gray-900">历史记录与异常回查</h3>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="搜索任务..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
            <Select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              options={[
                { value: 'all', label: '全部状态' },
                { value: 'COMPLETED', label: '已完成' },
                { value: 'ERROR', label: '异常' },
                { value: 'CANCELLED', label: '已取消' },
              ]}
              className="w-36"
            />
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">暂无记录</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">任务编号</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">客户</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">材料</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">状态</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">创建时间</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">完成时间</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((task) => (
                  <tr key={task.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm font-mono text-primary-600">{task.taskNumber}</td>
                    <td className="py-3 px-4 text-sm text-gray-900">{task.customerName}</td>
                    <td className="py-3 px-4 text-sm text-gray-500">{task.material?.name}</td>
                    <td className="py-3 px-4">
                      <span className={cn('badge', statusColors[task.status])}>
                        {statusLabels[task.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-500">{formatDate(task.createdAt)}</td>
                    <td className="py-3 px-4 text-sm text-gray-500">{formatDate(task.completedAt)}</td>
                    <td className="py-3 px-4">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSelectedTask(task)
                          setDetailOpen(true)
                        }}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Drawer isOpen={detailOpen} onClose={() => setDetailOpen(false)} title="任务详情" size="lg">
        {selectedTask && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">任务编号</p>
                <p className="font-medium">{selectedTask.taskNumber}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">客户名称</p>
                <p className="font-medium">{selectedTask.customerName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">材料</p>
                <p className="font-medium">{selectedTask.material?.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">尺寸</p>
                <p className="font-medium">{selectedTask.width}m × {selectedTask.length}m</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">数量</p>
                <p className="font-medium">{selectedTask.quantity}件</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">状态</p>
                <span className={cn('badge', statusColors[selectedTask.status])}>
                  {statusLabels[selectedTask.status]}
                </span>
              </div>
              <div>
                <p className="text-sm text-gray-500">创建时间</p>
                <p className="font-medium">{formatDate(selectedTask.createdAt)}</p>
              </div>
              {selectedTask.startedAt && (
                <div>
                  <p className="text-sm text-gray-500">开始时间</p>
                  <p className="font-medium">{formatDate(selectedTask.startedAt)}</p>
                </div>
              )}
              {selectedTask.completedAt && (
                <div>
                  <p className="text-sm text-gray-500">完成时间</p>
                  <p className="font-medium">{formatDate(selectedTask.completedAt)}</p>
                </div>
              )}
            </div>
            {selectedTask.notes && (
              <div>
                <p className="text-sm text-gray-500 mb-1">备注</p>
                <p className="text-gray-700">{selectedTask.notes}</p>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  )
}
