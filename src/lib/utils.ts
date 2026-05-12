import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { TaskStatus, Priority, MachineStatus, MaterialType } from './types'
import { format } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '-'
  return format(new Date(date), 'yyyy-MM-dd HH:mm')
}

export const statusColors: Record<TaskStatus, string> = {
  PENDING: 'bg-gray-100 text-gray-700',
  QUEUED: 'bg-blue-100 text-blue-700',
  PRINTING: 'bg-yellow-100 text-yellow-700',
  QUALITY_CHECK: 'bg-purple-100 text-purple-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
  ERROR: 'bg-red-100 text-red-700',
}

export const statusLabels: Record<TaskStatus, string> = {
  PENDING: '待处理',
  QUEUED: '已排队',
  PRINTING: '印刷中',
  QUALITY_CHECK: '质检中',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
  ERROR: '异常',
}

export const priorityColors: Record<Priority, string> = {
  LOW: 'bg-gray-100 text-gray-700',
  NORMAL: 'bg-blue-100 text-blue-700',
  HIGH: 'bg-orange-100 text-orange-700',
  URGENT: 'bg-red-100 text-red-700',
}

export const priorityLabels: Record<Priority, string> = {
  LOW: '低',
  NORMAL: '普通',
  HIGH: '高',
  URGENT: '紧急',
}

export const machineStatusColors: Record<MachineStatus, string> = {
  IDLE: 'bg-green-100 text-green-700',
  RUNNING: 'bg-blue-100 text-blue-700',
  MAINTENANCE: 'bg-yellow-100 text-yellow-700',
  ERROR: 'bg-red-100 text-red-700',
}

export const machineStatusLabels: Record<MachineStatus, string> = {
  IDLE: '空闲',
  RUNNING: '运行中',
  MAINTENANCE: '维护中',
  ERROR: '故障',
}

export const materialTypeLabels: Record<MaterialType, string> = {
  VINYL: '背胶',
  BANNER: '灯布',
  CANVAS: '油画布',
  MESH: '网格布',
  REFLECTIVE: '反光膜',
  OTHER: '其他',
}
