export type UserRole = 'admin' | 'executor'

export interface User {
  id: number
  username: string
  name: string
  role: UserRole
  created_at: string
}

export type SampleStatus = 'pending' | 'shipped' | 'in_transit' | 'delivered' | 'completed' | 'review' | 'returned'
export type Priority = 'low' | 'normal' | 'high' | 'urgent'

export interface Sample {
  id: number
  sample_code: string
  sample_name: string
  customer_name: string
  country: string
  category: string
  description?: string
  quantity: number
  unit: string
  weight?: number
  declared_value?: number
  sender: string
  status: SampleStatus
  priority: Priority
  created_by: number
  created_at: string
  updated_at: string
}

export type ShipmentStatus = 'shipped' | 'in_transit' | 'delivered' | 'returned' | 'lost'

export interface Shipment {
  id: number
  sample_id: number
  tracking_number: string
  courier: string
  sender_address: string
  receiver_address: string
  receiver_contact: string
  shipping_date: string
  expected_delivery_date?: string
  actual_delivery_date?: string
  status: ShipmentStatus
  notes?: string
  created_by: number
  created_at: string
}

export type NodeType = 'pickup' | 'transit' | 'customs' | 'delivery' | 'delivered' | 'exception'

export interface LogisticsNode {
  id: number
  shipment_id: number
  node_type: NodeType
  location: string
  description: string
  occurred_at: string
  operator?: string
  created_at: string
}

export type ConditionType = 'good' | 'minor_damage' | 'damaged' | 'lost'

export interface Feedback {
  id: number
  sample_id: number
  shipment_id: number
  received_by: string
  received_at: string
  condition: ConditionType
  feedback_note?: string
  needs_review: number
  review_status: 'pending' | 'approved' | 'rejected'
  reviewed_by?: number
  reviewed_at?: string
  created_at: string
}

export interface Notification {
  id: number
  type: 'timeout' | 'review' | 'status_change'
  sample_id?: number
  title: string
  message: string
  is_read: number
  created_at: string
}

export interface SampleHistory {
  id: number
  sample_id: number
  action: string
  old_status?: string
  new_status?: string
  details?: string
  operated_by: number
  operated_at: string
}

export interface TaskQueue {
  id: number
  task_type: string
  sample_ids: string
  target_status?: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress: number
  total: number
  error_message?: string
  created_by: number
  created_at: string
  started_at?: string
  completed_at?: string
}

export interface SampleWithShipment extends Sample {
  shipments: Shipment[]
}

export interface SampleDetail extends Sample {
  shipments: (Shipment & {
    logistics_nodes: LogisticsNode[]
    feedbacks: Feedback[]
  })[]
  history: SampleHistory[]
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginationParams {
  page?: number
  limit?: number
  sort?: string
  order?: 'asc' | 'desc'
}

export interface SampleFilterParams {
  status?: SampleStatus
  priority?: Priority
  country?: string
  category?: string
  search?: string
  dateFrom?: string
  dateTo?: string
  createdBy?: number
}
