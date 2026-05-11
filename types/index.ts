export type UserRole = 'admin' | 'worker'

export interface User {
  id: number
  username: string
  password: string
  name: string
  role: UserRole
  createdAt: string
  updatedAt: string
}

export interface UserSession {
  id: number
  userId: number
  token: string
  createdAt: string
  expiresAt: string
}

export type OrderStatus = 'pending' | 'weighing' | 'locked' | 'printed' | 'completed' | 'exception'
export type PrintStatus = 'pending' | 'printing' | 'printed' | 'failed'

export interface ProductSpec {
  id: number
  name: string
  variety: string
  specName: string
  unitWeight: number
  packageCount: number
  unitPrice: number
  description: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Order {
  id: number
  orderNo: string
  specId: number
  specName: string
  spec: ProductSpec
  totalWeight: number
  calculatedCount: number
  actualCount: number
  deviation: number
  unitPrice: number
  totalAmount: number
  status: OrderStatus
  operatorId: number
  operatorName: string
  lockedAt: string | null
  printedAt: string | null
  completedAt: string | null
  exceptionReason: string | null
  createdAt: string
  updatedAt: string
}

export interface PrintTask {
  id: number
  orderId: number
  orderNo: string
  printCount: number
  reprintCount: number
  lastPrintedAt: string | null
  status: PrintStatus
  errorMessage: string | null
  createdAt: string
  updatedAt: string
  order: Order
}

export interface DailyStats {
  date: string
  totalOrders: number
  totalWeight: number
  totalAmount: number
  pendingCount: number
  weighingCount: number
  lockedCount: number
  printedCount: number
  completedCount: number
  exceptionCount: number
}

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
}

export interface ListResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface LoginForm {
  username: string
  password: string
}

export interface WeighingForm {
  specId: number
  totalWeight: number
  actualCount?: number
}

export interface PaginationParams {
  page?: number
  pageSize?: number
}

export interface OrderFilterParams extends PaginationParams {
  status?: OrderStatus | OrderStatus[]
  dateFrom?: string
  dateTo?: string
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface PrintFilterParams extends PaginationParams {
  status?: PrintStatus | PrintStatus[]
  dateFrom?: string
  dateTo?: string
}
