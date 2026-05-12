export interface Seat {
  id: number;
  name: string;
  zone: string;
  has_power_socket: boolean;
  is_active: boolean;
  created_at: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
  created_at: string;
}

export type ReservationStatus = 'pending' | 'confirmed' | 'checked_in' | 'completed' | 'cancelled';

export interface Reservation {
  id: number;
  seat_id: number;
  user_id: number;
  date: string;
  start_time: string;
  end_time: string;
  status: ReservationStatus;
  check_in_time: string | null;
  check_out_time: string | null;
  created_at: string;
  seat?: Seat;
  user?: User;
}

export interface PowerControl {
  id: number;
  seat_id: number;
  reservation_id: number | null;
  is_on: boolean;
  controlled_by: number | null;
  controlled_at: string;
}

export interface TimeSlot {
  start: string;
  end: string;
}

export interface ConflictResult {
  hasConflict: boolean;
  conflictingReservations: Reservation[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
