export interface Customer {
  id: number
  name: string
  phone?: string
  address?: string
  type: 'individual' | 'business'
  credit_limit: number
  balance: number
  created_at: string
  updated_at: string
}

export interface WasteType {
  id: number
  code: string
  name: string
  category: string
  unit: string
  unit_price: number
  conversion_factor: number
  description?: string
  is_active: number
  created_at: string
  updated_at: string
}

export interface Weighing {
  id: number
  weighing_no: string
  customer_id: number
  waste_type_id: number
  gross_weight: number
  tare_weight: number
  net_weight: number
  unit_price: number
  total_amount: number
  is_locked: number
  locked_at?: string
  locked_by?: string
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  operator?: string
  remarks?: string
  created_at: string
  updated_at: string
  customer_name?: string
  waste_type_name?: string
}

export interface Transaction {
  id: number
  transaction_no: string
  weighing_id?: number
  customer_id: number
  type: 'income' | 'expense' | 'refund'
  amount: number
  payment_method?: string
  is_verified: number
  verified_at?: string
  verified_by?: string
  is_written_off: number
  written_off_at?: string
  written_off_by?: string
  status: 'pending' | 'verified' | 'written_off' | 'cancelled'
  operator?: string
  remarks?: string
  created_at: string
  updated_at: string
  customer_name?: string
  weighing_no?: string
}

export interface Exception {
  id: number
  type: string
  related_id?: number
  message: string
  level: 'info' | 'warning' | 'danger'
  is_resolved: number
  resolved_at?: string
  resolved_by?: string
  created_at: string
}

export interface Statistics {
  total_weighings: number
  total_amount: number
  total_weight: number
  pending_verification: number
  pending_write_off: number
  unresolved_exceptions: number
  daily_stats: DailyStat[]
  category_stats: CategoryStat[]
  customer_stats: CustomerStat[]
}

export interface DailyStat {
  date: string
  count: number
  amount: number
  weight: number
}

export interface CategoryStat {
  category: string
  count: number
  amount: number
  weight: number
}

export interface CustomerStat {
  customer_id: number
  customer_name: string
  count: number
  amount: number
  weight: number
}

export interface ApiResponse<T> {
  data?: T
  error?: string
  success: boolean
}
