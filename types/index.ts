export interface Shipment {
  id: number
  tracking_number: string
  order_number: string
  original_address: string
  cleaned_address: string
  recipient_name: string
  phone: string
  country: string
  province: string
  city: string
  district: string
  street: string
  zip_code: string
  status: 'pending' | 'cleaned' | 'verified' | 'exception' | 'printed'
  confidence_score: number
  has_exception: boolean
  exception_type: string
  exception_note: string
  created_at: string
  updated_at: string
  processed_by: string
  verified_by: string
  verified_at: string
}

export interface AuditLog {
  id: number
  shipment_id: number
  action: string
  field_changed: string
  old_value: string
  new_value: string
  operator: string
  operator_role: string
  created_at: string
}

export interface PrintQueue {
  id: number
  shipment_id: number
  status: 'pending' | 'printing' | 'printed' | 'failed'
  print_count: number
  last_printed_at: string
  printed_by: string
  created_at: string
}

export interface ReprintRecord {
  id: number
  shipment_id: number
  reason: string
  printed_by: string
  created_at: string
}

export interface LogisticsNode {
  id: number
  shipment_id: number
  node_type: 'created' | 'cleaned' | 'verified' | 'printed' | 'shipped' | 'delivered'
  node_name: string
  location: string
  operator: string
  happened_at: string
  created_at: string
}

export interface User {
  id: number
  username: string
  password: string
  role: 'admin' | 'operator' | 'reviewer'
  full_name: string
  created_at: string
}

export interface AddressCleanResult {
  country: string
  province: string
  city: string
  district: string
  street: string
  zip_code: string
  confidence_score: number
  has_exception: boolean
  exception_type: string
  exception_note: string
}
