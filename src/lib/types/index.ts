export type UserRole = 'admin' | 'worker';

export interface User {
  id: number;
  username: string;
  name: string;
  role: UserRole;
  created_at: string;
}

export type TaskStatus = 'pending' | 'queued' | 'in_progress' | 'completed' | 'cancelled';
export type WorkstationStatus = 'idle' | 'busy' | 'maintenance';

export interface Member {
  id: number;
  name: string;
  phone: string;
  license_plate: string;
  card_type: string;
  total_uses: number;
  remaining_uses: number;
  expire_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface Workstation {
  id: number;
  name: string;
  type: string;
  status: WorkstationStatus;
  current_task_id: number | null;
}

export interface Task {
  id: number;
  member_id: number;
  card_type: string;
  service_type: string;
  license_plate: string;
  priority: number;
  queue_order: number;
  status: TaskStatus;
  workstation_id: number | null;
  assigned_worker_id: number | null;
  notes: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  estimated_duration: number;
}

export interface TaskWithDetails extends Task {
  member_name: string;
  member_phone: string;
  workstation_name: string | null;
  worker_name: string | null;
}

export interface Verification {
  id: number;
  task_id: number;
  member_id: number;
  license_plate: string;
  card_type: string;
  service_type: string;
  verified_at: string;
  status: 'success' | 'failed' | 'refunded';
  notes: string | null;
}

export interface VerificationWithDetails extends Verification {
  member_name: string;
  member_phone: string;
}

export interface TaskLog {
  id: number;
  task_id: number;
  from_status: TaskStatus | null;
  to_status: TaskStatus;
  user_id: number | null;
  notes: string | null;
  created_at: string;
  user_name: string | null;
}

export interface DailyStats {
  total: number;
  completed: number;
  in_progress: number;
  queued: number;
  pending: number;
  cancelled: number;
  by_card_type: Record<string, number>;
  by_service_type: Record<string, number>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
