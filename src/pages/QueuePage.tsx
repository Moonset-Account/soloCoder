import { useState, useEffect } from 'react'
import { Plus, Search, GripVertical, Eye, Play, Check, X } from 'lucide-react'
import type { Task, TaskStatus, Priority } from '../lib/types'
import { getTasks, createTask, updateTaskStatus, updateTaskOrder, getMaterials } from '../lib/api'
import { cn, statusColors, statusLabels, priorityColors, priorityLabels, formatDate } from '../lib/utils'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Drawer } from '../components/ui/Drawer'
import { ToastContainer } from '../components/ui/Toast'

interface QueuePageProps {
  isAdmin: boolean
}

type Toast = { id: string; message: string; type: 'success' | 'error' | 'info' }

export function QueuePage({ isAdmin }: QueuePageProps) {
  const [tasks, setTasks] = useState<(Task & { material?: any; machine?: any; assignedTo?: any })[]>([])
  const [materials, setMaterials] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterPriority, setFilterPriority] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])

  const [formData, setFormData] = useState({
    taskNumber: '',
    customerName: '',
    materialId: '',
    width: '',
    length: '',
    quantity: '',
    priority: 'NORMAL' as Priority,
    notes: '',
  })

  const addToast = (message: string, type: Toast['type'] = 'info') => {
    const id = Date.now().toString()
    setToasts((prev) => [...prev, { id, message, type }])
  }

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    const [tasksRes, materialsRes] = await Promise.all([getTasks(), getMaterials()])
    if (tasksRes.success && tasksRes.data) {
      setTasks(tasksRes.data)
    }
    if (materialsRes.success && materialsRes.data) {
      setMaterials(materialsRes.data)
    }
    setLoading(false)
  }

  const filteredTasks = tasks.filter((task) => {
    if (filterStatus !== 'all' && task.status !== filterStatus) return false
    if (filterPriority !== 'all' && task.priority !== filterPriority) return false
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return (
        task.taskNumber.toLowerCase().includes(query) ||
        task.customerName.toLowerCase().includes(query)
      )
    }
    return true
  })

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return

    const newTasks = [...filteredTasks]
    const [draggedItem] = newTasks.splice(draggedIndex, 1)
    newTasks.splice(index, 0, draggedItem)

    const orderUpdates = newTasks.map((task, idx) => ({
      id: task.id,
      orderIndex: idx,
    }))

    updateTaskOrder(orderUpdates).then((res) => {
      if (res.success) {
        setTasks(newTasks.map((t, idx) => ({ ...t, orderIndex: idx })))
        addToast('队列顺序已更新', 'success')
      }
    })

    setDraggedIndex(index)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault()
    const res = await createTask({
      ...formData,
      width: parseFloat(formData.width),
      length: parseFloat(formData.length),
      quantity: parseInt(formData.quantity),
    })
    if (res.success) {
      addToast('任务创建成功', 'success')
      setCreateOpen(false)
      loadData()
      setFormData({
        taskNumber: '',
        customerName: '',
        materialId: '',
        width: '',
        length: '',
        quantity: '',
        priority: 'NORMAL',
        notes: '',
      })
    } else {
      addToast(res.error || '创建失败', 'error')
    }
  }

  async function handleStatusChange(taskId: string, newStatus: TaskStatus) {
    const res = await updateTaskStatus(taskId, newStatus)
    if (res.success) {
      addToast('状态更新成功', 'success')
      loadData()
    } else {
      addToast(res.error || '更新失败', 'error')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-1 items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="搜索任务编号或客户名称..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            options={[
              { value: 'all', label: '全部状态' },
              { value: 'PENDING', label: '待处理' },
              { value: 'QUEUED', label: '已排队' },
              { value: 'PRINTING', label: '印刷中' },
              { value: 'QUALITY_CHECK', label: '质检中' },
              { value: 'COMPLETED', label: '已完成' },
              { value: 'ERROR', label: '异常' },
            ]}
            className="w-36"
          />
          <Select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            options={[
              { value: 'all', label: '全部优先级' },
              { value: 'LOW', label: '低' },
              { value: 'NORMAL', label: '普通' },
              { value: 'HIGH', label: '高' },
              { value: 'URGENT', label: '紧急' },
            ]}
            className="w-36"
          />
        </div>
        {isAdmin && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            新建任务
          </Button>
        )}
      </div>

      {filteredTasks.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border">
          <p className="text-gray-500">暂无任务数据</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task, index) => (
            <div
              key={task.id}
              draggable={isAdmin && ['PENDING', 'QUEUED'].includes(task.status)}
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              className={cn(
                'bg-white rounded-xl border p-4 transition-all',
                draggedIndex === index && 'opacity-50 scale-95',
                isAdmin && ['PENDING', 'QUEUED'].includes(task.status) && 'cursor-move hover:shadow-md'
              )}
            >
              <div className="flex items-start gap-4">
                {isAdmin && ['PENDING', 'QUEUED'].includes(task.status) && (
                  <div className="text-gray-400 mt-1">
                    <GripVertical className="w-5 h-5" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-mono text-sm font-medium text-primary-600">
                      {task.taskNumber}
                    </span>
                    <span className={cn('badge', statusColors[task.status])}>
                      {statusLabels[task.status]}
                    </span>
                    <span className={cn('badge', priorityColors[task.priority])}>
                      {priorityLabels[task.priority]}
                    </span>
                  </div>
                  <h3 className="font-medium text-gray-900 mb-1">{task.customerName}</h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                    <span>材料: {task.material?.name}</span>
                    <span>尺寸: {task.width}m × {task.length}m</span>
                    <span>数量: {task.quantity}件</span>
                    {task.machine && <span>设备: {task.machine.name}</span>}
                    {task.assignedTo && <span>操作: {task.assignedTo.name}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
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
                  {task.status === 'PENDING' && (
                    <Button size="sm" onClick={() => handleStatusChange(task.id, 'QUEUED')}>
                      <Play className="w-4 h-4" />
                    </Button>
                  )}
                  {task.status === 'QUEUED' && (
                    <Button size="sm" onClick={() => handleStatusChange(task.id, 'PRINTING')}>
                      <Play className="w-4 h-4" />
                    </Button>
                  )}
                  {task.status === 'PRINTING' && (
                    <Button size="sm" onClick={() => handleStatusChange(task.id, 'QUALITY_CHECK')}>
                      <Check className="w-4 h-4" />
                    </Button>
                  )}
                  {task.status === 'QUALITY_CHECK' && (
                    <Button size="sm" onClick={() => handleStatusChange(task.id, 'COMPLETED')}>
                      <Check className="w-4 h-4" />
                    </Button>
                  )}
                  {task.status === 'ERROR' && (
                    <Button variant="danger" size="sm" onClick={() => handleStatusChange(task.id, 'PENDING')}>
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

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

      <Drawer isOpen={createOpen} onClose={() => setCreateOpen(false)} title="新建任务" size="md">
        <form onSubmit={handleCreateTask} className="p-6 space-y-4">
          <Input
            label="任务编号"
            value={formData.taskNumber}
            onChange={(e) => setFormData({ ...formData, taskNumber: e.target.value })}
            placeholder="例如: T20240501001"
            required
          />
          <Input
            label="客户名称"
            value={formData.customerName}
            onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
            placeholder="输入客户名称"
            required
          />
          <Select
            label="材料"
            value={formData.materialId}
            onChange={(e) => setFormData({ ...formData, materialId: e.target.value })}
            options={[
              { value: '', label: '请选择材料' },
              ...materials.map((m) => ({ value: m.id, label: m.name })),
            ]}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="宽度 (m)"
              type="number"
              step="0.01"
              value={formData.width}
              onChange={(e) => setFormData({ ...formData, width: e.target.value })}
              placeholder="1.5"
              required
            />
            <Input
              label="长度 (m)"
              type="number"
              step="0.01"
              value={formData.length}
              onChange={(e) => setFormData({ ...formData, length: e.target.value })}
              placeholder="3.0"
              required
            />
          </div>
          <Input
            label="数量"
            type="number"
            value={formData.quantity}
            onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
            placeholder="10"
            required
          />
          <Select
            label="优先级"
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
            options={[
              { value: 'LOW', label: '低' },
              { value: 'NORMAL', label: '普通' },
              { value: 'HIGH', label: '高' },
              { value: 'URGENT', label: '紧急' },
            ]}
          />
          <div className="pt-4">
            <Button type="submit" className="w-full">
              创建任务
            </Button>
          </div>
        </form>
      </Drawer>

      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  )
}
