import { db } from './db';
import type { Reservation, ConflictResult, ReservationStatus } from '../types';

export function checkTimeConflict(
  seatId: number,
  date: string,
  startTime: string,
  endTime: string,
  excludeReservationId?: number
): ConflictResult {
  let sql = `
    SELECT r.*, s.name as seat_name, u.name as user_name
    FROM reservations r
    JOIN seats s ON r.seat_id = s.id
    JOIN users u ON r.user_id = u.id
    WHERE r.seat_id = ? 
      AND r.date = ? 
      AND r.status NOT IN ('cancelled', 'completed')
  `;
  
  const params: (number | string)[] = [seatId, date];
  
  if (excludeReservationId) {
    sql += ' AND r.id != ?';
    params.push(excludeReservationId);
  }

  const existingReservations = db.prepare(sql).all(...params) as Reservation[];
  
  const conflictingReservations: Reservation[] = [];

  for (const existing of existingReservations) {
    if (isTimeOverlapping(startTime, endTime, existing.start_time, existing.end_time)) {
      conflictingReservations.push(existing);
    }
  }

  return {
    hasConflict: conflictingReservations.length > 0,
    conflictingReservations,
  };
}

export function isTimeOverlapping(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  const toMinutes = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  };

  const s1 = toMinutes(start1);
  const e1 = toMinutes(end1);
  const s2 = toMinutes(start2);
  const e2 = toMinutes(end2);

  return s1 < e2 && s2 < e1;
}

export function validateTimeSlot(startTime: string, endTime: string): { valid: boolean; error?: string } {
  const toMinutes = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  };

  const start = toMinutes(startTime);
  const end = toMinutes(endTime);

  if (start >= end) {
    return { valid: false, error: '结束时间必须晚于开始时间' };
  }

  const opening = 8 * 60;
  const closing = 22 * 60;

  if (start < opening || end > closing) {
    return { valid: false, error: '预约时间必须在 08:00-22:00 之间' };
  }

  const duration = end - start;
  if (duration < 30) {
    return { valid: false, error: '预约时长至少为 30 分钟' };
  }
  if (duration > 8 * 60) {
    return { valid: false, error: '单次预约最长为 8 小时' };
  }

  return { valid: true };
}

export function transitionReservationStatus(
  reservationId: number,
  newStatus: ReservationStatus,
  userId?: number
): { success: boolean; error?: string } {
  const reservation = db
    .prepare('SELECT * FROM reservations WHERE id = ?')
    .get(reservationId) as Reservation | undefined;

  if (!reservation) {
    return { success: false, error: '预约不存在' };
  }

  const validTransitions: Record<ReservationStatus, ReservationStatus[]> = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['checked_in', 'cancelled'],
    checked_in: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
  };

  const currentStatus = reservation.status;

  if (!validTransitions[currentStatus]?.includes(newStatus)) {
    return {
      success: false,
      error: `无法从 ${getStatusText(currentStatus)} 转换为 ${getStatusText(newStatus)}`,
    };
  }

  const updates: string[] = ['status = ?'];
  const params: (string | number)[] = [newStatus];

  if (newStatus === 'checked_in') {
    updates.push('check_in_time = CURRENT_TIMESTAMP');
  }
  if (newStatus === 'completed') {
    updates.push('check_out_time = CURRENT_TIMESTAMP');
  }

  params.push(reservationId);

  const sql = `UPDATE reservations SET ${updates.join(', ')} WHERE id = ?`;
  db.prepare(sql).run(...params);

  return { success: true };
}



export function createReservation(
  seatId: number,
  userId: number,
  date: string,
  startTime: string,
  endTime: string
): { success: boolean; reservationId?: number; error?: string } {
  const timeValidation = validateTimeSlot(startTime, endTime);
  if (!timeValidation.valid) {
    return { success: false, error: timeValidation.error };
  }

  const conflict = checkTimeConflict(seatId, date, startTime, endTime);
  if (conflict.hasConflict) {
    return { success: false, error: '该时段已被预约' };
  }

  const result = db
    .prepare(
      `
      INSERT INTO reservations (seat_id, user_id, date, start_time, end_time, status)
      VALUES (?, ?, ?, ?, ?, 'confirmed')
    `
    )
    .run(seatId, userId, date, startTime, endTime);

  return { success: true, reservationId: Number(result.lastInsertRowid) };
}

export function updateReservationTime(
  reservationId: number,
  newStartTime: string,
  newEndTime: string
): { success: boolean; error?: string } {
  const reservation = db
    .prepare('SELECT * FROM reservations WHERE id = ?')
    .get(reservationId) as Reservation | undefined;

  if (!reservation) {
    return { success: false, error: '预约不存在' };
  }

  if (reservation.status === 'cancelled' || reservation.status === 'completed') {
    return { success: false, error: '无法修改已取消或已完成的预约' };
  }

  const timeValidation = validateTimeSlot(newStartTime, newEndTime);
  if (!timeValidation.valid) {
    return { success: false, error: timeValidation.error };
  }

  const conflict = checkTimeConflict(
    reservation.seat_id,
    reservation.date,
    newStartTime,
    newEndTime,
    reservationId
  );
  if (conflict.hasConflict) {
    return { success: false, error: '该时段已被预约' };
  }

  db
    .prepare(
      `
      UPDATE reservations 
      SET start_time = ?, end_time = ?
      WHERE id = ?
    `
    )
    .run(newStartTime, newEndTime, reservationId);

  return { success: true };
}

export function getStatusText(status: string): string {
  const statusMap: Record<string, string> = {
    pending: '待确认',
    confirmed: '已确认',
    checked_in: '已签到',
    completed: '已完成',
    cancelled: '已取消',
  };
  return statusMap[status] || status;
}

export function getStatusColor(status: string): string {
  const colorMap: Record<string, string> = {
    pending: '#f59e0b',
    confirmed: '#3b82f6',
    checked_in: '#10b981',
    completed: '#6b7280',
    cancelled: '#ef4444',
  };
  return colorMap[status] || '#6b7280';
}
