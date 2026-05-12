export enum Role {
  ADMIN = 'ADMIN',
  WORKER = 'WORKER',
}

export enum MachineStatus {
  IDLE = 'IDLE',
  RUNNING = 'RUNNING',
  MAINTENANCE = 'MAINTENANCE',
  ERROR = 'ERROR',
}

export enum MaterialType {
  VINYL = 'VINYL',
  BANNER = 'BANNER',
  CANVAS = 'CANVAS',
  MESH = 'MESH',
  REFLECTIVE = 'REFLECTIVE',
  OTHER = 'OTHER',
}

export enum Priority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum TaskStatus {
  PENDING = 'PENDING',
  QUEUED = 'QUEUED',
  PRINTING = 'PRINTING',
  QUALITY_CHECK = 'QUALITY_CHECK',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  ERROR = 'ERROR',
}

export interface User {
  id: string
  name: string
  email: string
  role: Role
  createdAt: Date
  updatedAt: Date
}

export interface Machine {
  id: string
  name: string
  model: string | null
  status: MachineStatus
  maxWidth: number
  maxLength: number
  currentTaskId: string | null
  createdAt: Date
  updatedAt: Date
}

export interface Material {
  id: string
  name: string
  type: MaterialType
  color: string
  width: number
  totalLength: number
  usedLength: number
  unit: string
  createdAt: Date
  updatedAt: Date
}

export interface Task {
  id: string
  taskNumber: string
  customerName: string
  materialId: string
  machineId: string | null
  width: number
  length: number
  quantity: number
  priority: Priority
  status: TaskStatus
  orderIndex: number
  notes: string | null
  assignedToId: string | null
  startedAt: Date | null
  completedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export interface TaskLog {
  id: string
  taskId: string
  action: string
  fromStatus: TaskStatus | null
  toStatus: TaskStatus | null
  userId: string | null
  notes: string | null
  createdAt: Date
}
