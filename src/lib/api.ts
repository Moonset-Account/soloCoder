import type { Task, Material, Machine, User, TaskStatus, Priority } from './types'

export interface ApiResponse<T> {
  data?: T
  error?: string
  success: boolean
}

const MOCK_MATERIALS: Material[] = [
  {
    id: 'mat-1',
    name: '户外背胶PP',
    type: 'VINYL' as any,
    color: '白色',
    width: 1.52,
    totalLength: 100,
    usedLength: 35.5,
    unit: '米',
    createdAt: new Date('2024-05-01'),
    updatedAt: new Date('2024-05-01'),
  },
  {
    id: 'mat-2',
    name: '520灯布',
    type: 'BANNER' as any,
    color: '白色',
    width: 1.8,
    totalLength: 200,
    usedLength: 88.2,
    unit: '米',
    createdAt: new Date('2024-05-01'),
    updatedAt: new Date('2024-05-01'),
  },
  {
    id: 'mat-3',
    name: '油画布',
    type: 'CANVAS' as any,
    color: '米白',
    width: 1.27,
    totalLength: 50,
    usedLength: 12.8,
    unit: '米',
    createdAt: new Date('2024-05-01'),
    updatedAt: new Date('2024-05-01'),
  },
  {
    id: 'mat-4',
    name: '反光膜',
    type: 'REFLECTIVE' as any,
    color: '白色',
    width: 1.22,
    totalLength: 45.7,
    usedLength: 8.3,
    unit: '米',
    createdAt: new Date('2024-05-01'),
    updatedAt: new Date('2024-05-01'),
  },
]

const MOCK_MACHINES: Machine[] = [
  {
    id: 'mach-1',
    name: '喷绘机-A1',
    model: 'HP DesignJet Z6',
    status: 'IDLE' as any,
    maxWidth: 1.6,
    maxLength: 50,
    currentTaskId: null,
    createdAt: new Date('2024-05-01'),
    updatedAt: new Date('2024-05-01'),
  },
  {
    id: 'mach-2',
    name: '喷绘机-A2',
    model: 'Epson SureColor S80600',
    status: 'RUNNING' as any,
    maxWidth: 1.8,
    maxLength: 100,
    currentTaskId: null,
    createdAt: new Date('2024-05-01'),
    updatedAt: new Date('2024-05-01'),
  },
  {
    id: 'mach-3',
    name: '喷绘机-B1',
    model: 'Canon imagePROGRAF',
    status: 'MAINTENANCE' as any,
    maxWidth: 1.5,
    maxLength: 50,
    currentTaskId: null,
    createdAt: new Date('2024-05-01'),
    updatedAt: new Date('2024-05-01'),
  },
]

const MOCK_USERS: User[] = [
  {
    id: 'user-1',
    name: '管理员',
    email: 'admin@example.com',
    role: 'ADMIN' as any,
    createdAt: new Date('2024-05-01'),
    updatedAt: new Date('2024-05-01'),
  },
  {
    id: 'user-2',
    name: '张三',
    email: 'zhangsan@example.com',
    role: 'WORKER' as any,
    createdAt: new Date('2024-05-01'),
    updatedAt: new Date('2024-05-01'),
  },
  {
    id: 'user-3',
    name: '李四',
    email: 'lisi@example.com',
    role: 'WORKER' as any,
    createdAt: new Date('2024-05-01'),
    updatedAt: new Date('2024-05-01'),
  },
]

let MOCK_TASKS: (Task & { material?: Material; machine?: Machine; assignedTo?: User; logs?: any[] })[] = [
  {
    id: 'task-1',
    taskNumber: 'T20240501001',
    customerName: '万科地产',
    materialId: 'mat-1',
    machineId: 'mach-1',
    width: 1.2,
    length: 3.5,
    quantity: 5,
    priority: 'HIGH' as Priority,
    status: 'PRINTING' as TaskStatus,
    orderIndex: 0,
    notes: null,
    assignedToId: 'user-2',
    startedAt: new Date(Date.now() - 3600000),
    completedAt: null,
    createdAt: new Date(Date.now() - 86400000),
    updatedAt: new Date(),
    material: MOCK_MATERIALS[0],
    machine: MOCK_MACHINES[0],
    assignedTo: MOCK_USERS[1],
    logs: [],
  },
  {
    id: 'task-2',
    taskNumber: 'T20240501002',
    customerName: '华为旗舰店',
    materialId: 'mat-2',
    machineId: 'mach-2',
    width: 1.5,
    length: 8.0,
    quantity: 2,
    priority: 'URGENT' as Priority,
    status: 'QUEUED' as TaskStatus,
    orderIndex: 1,
    notes: null,
    assignedToId: 'user-3',
    startedAt: null,
    completedAt: null,
    createdAt: new Date(Date.now() - 72000000),
    updatedAt: new Date(),
    material: MOCK_MATERIALS[1],
    machine: MOCK_MACHINES[1],
    assignedTo: MOCK_USERS[2],
    logs: [],
  },
  {
    id: 'task-3',
    taskNumber: 'T20240501003',
    customerName: '星巴克咖啡',
    materialId: 'mat-1',
    machineId: 'mach-1',
    width: 0.8,
    length: 2.0,
    quantity: 10,
    priority: 'NORMAL' as Priority,
    status: 'QUEUED' as TaskStatus,
    orderIndex: 2,
    notes: null,
    assignedToId: null,
    startedAt: null,
    completedAt: null,
    createdAt: new Date(Date.now() - 64800000),
    updatedAt: new Date(),
    material: MOCK_MATERIALS[0],
    machine: MOCK_MACHINES[0],
    assignedTo: undefined,
    logs: [],
  },
  {
    id: 'task-4',
    taskNumber: 'T20240501004',
    customerName: '特斯拉展厅',
    materialId: 'mat-3',
    machineId: null,
    width: 1.0,
    length: 1.5,
    quantity: 3,
    priority: 'LOW' as Priority,
    status: 'PENDING' as TaskStatus,
    orderIndex: 3,
    notes: null,
    assignedToId: null,
    startedAt: null,
    completedAt: null,
    createdAt: new Date(Date.now() - 54000000),
    updatedAt: new Date(),
    material: MOCK_MATERIALS[2],
    machine: undefined,
    assignedTo: undefined,
    logs: [],
  },
  {
    id: 'task-5',
    taskNumber: 'T20240501005',
    customerName: '交通局',
    materialId: 'mat-4',
    machineId: 'mach-1',
    width: 0.6,
    length: 1.2,
    quantity: 50,
    priority: 'HIGH' as Priority,
    status: 'QUALITY_CHECK' as TaskStatus,
    orderIndex: 4,
    notes: null,
    assignedToId: 'user-2',
    startedAt: new Date(Date.now() - 7200000),
    completedAt: new Date(Date.now() - 1800000),
    createdAt: new Date(Date.now() - 172800000),
    updatedAt: new Date(),
    material: MOCK_MATERIALS[3],
    machine: MOCK_MACHINES[0],
    assignedTo: MOCK_USERS[1],
    logs: [],
  },
  {
    id: 'task-6',
    taskNumber: 'T20240501006',
    customerName: '万达广场',
    materialId: 'mat-2',
    machineId: 'mach-2',
    width: 1.8,
    length: 15.0,
    quantity: 1,
    priority: 'NORMAL' as Priority,
    status: 'COMPLETED' as TaskStatus,
    orderIndex: 5,
    notes: null,
    assignedToId: 'user-3',
    startedAt: new Date(Date.now() - 86400000),
    completedAt: new Date(Date.now() - 72000000),
    createdAt: new Date(Date.now() - 259200000),
    updatedAt: new Date(),
    material: MOCK_MATERIALS[1],
    machine: MOCK_MACHINES[1],
    assignedTo: MOCK_USERS[2],
    logs: [],
  },
  {
    id: 'task-7',
    taskNumber: 'T20240501007',
    customerName: '肯德基',
    materialId: 'mat-1',
    machineId: 'mach-1',
    width: 1.0,
    length: 2.5,
    quantity: 8,
    priority: 'NORMAL' as Priority,
    status: 'ERROR' as TaskStatus,
    orderIndex: 6,
    notes: '喷头堵塞，需要维修',
    assignedToId: 'user-2',
    startedAt: new Date(Date.now() - 14400000),
    completedAt: null,
    createdAt: new Date(Date.now() - 28800000),
    updatedAt: new Date(),
    material: MOCK_MATERIALS[0],
    machine: MOCK_MACHINES[0],
    assignedTo: MOCK_USERS[1],
    logs: [],
  },
]

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function getTasks(params?: {
  status?: TaskStatus
  priority?: Priority
  machineId?: string
  search?: string
}): Promise<ApiResponse<(Task & { material?: Material; machine?: Machine; assignedTo?: User; logs?: any[] })[]>> {
  await delay(300)

  let filtered = [...MOCK_TASKS]

  if (params?.status) {
    filtered = filtered.filter((t) => t.status === params.status)
  }
  if (params?.priority) {
    filtered = filtered.filter((t) => t.priority === params.priority)
  }
  if (params?.machineId) {
    filtered = filtered.filter((t) => t.machineId === params.machineId)
  }
  if (params?.search) {
    const query = params.search.toLowerCase()
    filtered = filtered.filter(
      (t) =>
        t.taskNumber.toLowerCase().includes(query) ||
        t.customerName.toLowerCase().includes(query)
    )
  }

  filtered.sort((a, b) => {
    const priorityOrder = { URGENT: 4, HIGH: 3, NORMAL: 2, LOW: 1 }
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    }
    return a.orderIndex - b.orderIndex
  })

  return { data: filtered, success: true }
}

export async function getTaskById(id: string): Promise<ApiResponse<Task & { material?: Material; machine?: Machine; assignedTo?: User; logs?: any[] }>> {
  await delay(200)
  const task = MOCK_TASKS.find((t) => t.id === id)
  if (!task) return { error: '任务不存在', success: false }
  return { data: task, success: true }
}

export async function createTask(data: {
  taskNumber: string
  customerName: string
  materialId: string
  width: number
  length: number
  quantity: number
  priority: Priority
  notes?: string
}): Promise<ApiResponse<Task & { material?: Material; machine?: Machine; assignedTo?: User; logs?: any[] }>> {
  await delay(500)

  const maxOrderIndex = Math.max(...MOCK_TASKS.map((t) => t.orderIndex), 0)
  const material = MOCK_MATERIALS.find((m) => m.id === data.materialId)

  const newTask: (Task & { material?: Material; machine?: Machine; assignedTo?: User; logs?: any[] }) = {
    id: `task-${Date.now()}`,
    ...data,
    status: 'PENDING' as TaskStatus,
    machineId: null,
    assignedToId: null,
    orderIndex: maxOrderIndex + 1,
    startedAt: null,
    completedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    material,
    machine: undefined,
    assignedTo: undefined,
    logs: [],
  }

  MOCK_TASKS.push(newTask)

  return { data: newTask, success: true }
}

export async function updateTaskStatus(
  id: string,
  status: TaskStatus,
  userId?: string,
  notes?: string
): Promise<ApiResponse<Task & { material?: Material; machine?: Machine; assignedTo?: User; logs?: any[] }>> {
  await delay(300)

  const taskIndex = MOCK_TASKS.findIndex((t) => t.id === id)
  if (taskIndex === -1) return { error: '任务不存在', success: false }

  const oldTask = MOCK_TASKS[taskIndex]
  const updateData: Partial<Task> = { status, updatedAt: new Date() }

  if (status === 'PRINTING') {
    updateData.startedAt = new Date()
  } else if (status === 'COMPLETED') {
    updateData.completedAt = new Date()
  }

  MOCK_TASKS[taskIndex] = { ...oldTask, ...updateData }

  return { data: MOCK_TASKS[taskIndex], success: true }
}

export async function updateTaskOrder(
  tasks: { id: string; orderIndex: number }[]
): Promise<ApiResponse<boolean>> {
  await delay(300)

  tasks.forEach(({ id, orderIndex }) => {
    const taskIndex = MOCK_TASKS.findIndex((t) => t.id === id)
    if (taskIndex !== -1) {
      MOCK_TASKS[taskIndex].orderIndex = orderIndex
      MOCK_TASKS[taskIndex].updatedAt = new Date()
    }
  })

  return { data: true, success: true }
}

export async function getMaterials(): Promise<ApiResponse<Material[]>> {
  await delay(200)
  return { data: [...MOCK_MATERIALS], success: true }
}

export async function getMachines(): Promise<ApiResponse<Machine[]>> {
  await delay(200)
  return { data: [...MOCK_MACHINES], success: true }
}

export async function getUsers(): Promise<ApiResponse<User[]>> {
  await delay(200)
  return { data: [...MOCK_USERS], success: true }
}

export async function getStatistics(): Promise<ApiResponse<any>> {
  await delay(300)

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const todayTasks = MOCK_TASKS.filter(
    (t) => new Date(t.createdAt) >= todayStart
  ).length

  const statusCounts: { status: TaskStatus; _count: number }[] = []
  const statusGroup = {} as Record<TaskStatus, number>
  MOCK_TASKS.forEach((t) => {
    statusGroup[t.status] = (statusGroup[t.status] || 0) + 1
  })
  Object.entries(statusGroup).forEach(([status, count]) => {
    statusCounts.push({ status: status as TaskStatus, _count: count as number })
  })

  const priorityCounts: { priority: Priority; _count: number }[] = []
  const priorityGroup = {} as Record<Priority, number>
  MOCK_TASKS.forEach((t) => {
    priorityGroup[t.priority] = (priorityGroup[t.priority] || 0) + 1
  })
  Object.entries(priorityGroup).forEach(([priority, count]) => {
    priorityCounts.push({ priority: priority as Priority, _count: count as number })
  })

  return {
    data: {
      todayTasks,
      statusCounts,
      priorityCounts,
      materials: MOCK_MATERIALS.map((m) => ({
        id: m.id,
        name: m.name,
        totalLength: m.totalLength,
        usedLength: m.usedLength,
      })),
    },
    success: true,
  }
}
