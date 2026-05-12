import React, { useState, useEffect, useRef } from 'react';
import type { Reservation, Seat } from '../types';
import { getStatusText, getStatusColor } from '../lib/reservation-service';

interface ReservationCalendarProps {
  reservations: (Reservation & { seat_name?: string; user_name?: string })[];
  seats: Seat[];
  selectedDate: string;
  onDateChange: (date: string) => void;
  onReservationUpdate?: (reservationId: number, startTime: string, endTime: string) => void;
  isAdmin?: boolean;
}

const HOURS = Array.from({ length: 15 }, (_, i) => i + 8);
const SLOT_HEIGHT = 40;

export default function ReservationCalendar({
  reservations,
  seats,
  selectedDate,
  onDateChange,
  onReservationUpdate,
  isAdmin = false,
}: ReservationCalendarProps) {
  const [dragging, setDragging] = useState<{
    reservationId: number;
    type: 'move' | 'resize-start' | 'resize-end';
    startY: number;
    originalStart: number;
    originalEnd: number;
  } | null>(null);
  const [previewTimes, setPreviewTimes] = useState<{ start: string; end: string } | null>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  const timeToPixel = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    return (h - 8) * SLOT_HEIGHT + (m / 60) * SLOT_HEIGHT;
  };

  const pixelToTime = (pixel: number) => {
    const totalMinutes = (pixel / SLOT_HEIGHT) * 60;
    const hours = Math.floor(totalMinutes / 60) + 8;
    const minutes = Math.round((totalMinutes % 60) / 30) * 30;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  };

  const handleMouseDown = (
    e: React.MouseEvent,
    reservationId: number,
    type: 'move' | 'resize-start' | 'resize-end'
  ) => {
    if (!isAdmin) return;
    e.preventDefault();
    const reservation = reservations.find((r) => r.id === reservationId);
    if (!reservation) return;

    setDragging({
      reservationId,
      type,
      startY: e.clientY,
      originalStart: timeToPixel(reservation.start_time),
      originalEnd: timeToPixel(reservation.end_time),
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging || !calendarRef.current) return;

    const rect = calendarRef.current.getBoundingClientRect();
    const deltaY = e.clientY - dragging.startY;
    const duration = dragging.originalEnd - dragging.originalStart;

    let newStartPixel = dragging.originalStart;
    let newEndPixel = dragging.originalEnd;

    if (dragging.type === 'move') {
      newStartPixel = Math.max(0, Math.min(dragging.originalStart + deltaY, 14 * SLOT_HEIGHT - duration));
      newEndPixel = newStartPixel + duration;
    } else if (dragging.type === 'resize-start') {
      newStartPixel = Math.max(0, Math.min(dragging.originalStart + deltaY, newEndPixel - SLOT_HEIGHT / 2));
    } else if (dragging.type === 'resize-end') {
      newEndPixel = Math.max(newStartPixel + SLOT_HEIGHT / 2, Math.min(dragging.originalEnd + deltaY, 14 * SLOT_HEIGHT));
    }

    const newStartTime = pixelToTime(newStartPixel);
    const newEndTime = pixelToTime(newEndPixel);

    setPreviewTimes({ start: newStartTime, end: newEndTime });
  };

  const handleMouseUp = () => {
    if (dragging && previewTimes && onReservationUpdate) {
      onReservationUpdate(dragging.reservationId, previewTimes.start, previewTimes.end);
    }
    setDragging(null);
    setPreviewTimes(null);
  };

  const getReservationsBySeat = (seatId: number) => {
    return reservations.filter((r) => r.seat_id === seatId);
  };

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden">
      <div className="p-4 border-b flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-lg font-semibold text-gray-800">资源日历</h3>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div
        ref={calendarRef}
        className="overflow-x-auto"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <div className="min-w-[800px]">
          <div className="flex border-b">
            <div className="w-24 min-w-24 p-2 border-r bg-gray-50 font-medium text-gray-600 text-sm">
              座位 / 时间
            </div>
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="flex-1 min-w-[60px] p-2 text-center border-r last:border-r-0 bg-gray-50 text-sm text-gray-600"
              >
                {hour}:00
              </div>
            ))}
          </div>

          {seats.map((seat) => (
            <div key={seat.id} className="flex border-b last:border-b-0">
              <div className="w-24 min-w-24 p-2 border-r bg-gray-50">
                <div className="font-medium text-gray-800 text-sm">{seat.name}</div>
                <div className="text-xs text-gray-500">{seat.zone}</div>
                {seat.has_power_socket && (
                  <div className="text-xs text-blue-600">⚡ 有电源</div>
                )}
              </div>

              <div className="flex-1 relative" style={{ height: `${14 * SLOT_HEIGHT}px` }}>
                {HOURS.slice(0, -1).map((_, index) => (
                  <div
                    key={index}
                    className="absolute border-r border-gray-100"
                    style={{
                      left: `${((index + 1) / 14) * 100}%,
                      top: 0,
                      bottom: 0,
                    }}
                  />
                ))}

                {getReservationsBySeat(seat.id).map((reservation) => {
                  const top = timeToPixel(reservation.start_time);
                  const height = timeToPixel(reservation.end_time) - top;
                  const isDraggingThis = dragging?.reservationId === reservation.id;
                  const displayStart = isDraggingThis && previewTimes ? previewTimes.start : reservation.start_time;
                  const displayEnd = isDraggingThis && previewTimes ? previewTimes.end : reservation.end_time;
                  const displayTop = isDraggingThis && previewTimes ? timeToPixel(previewTimes.start) : top;
                  const displayHeight = isDraggingThis && previewTimes
                    ? timeToPixel(previewTimes.end) - displayTop
                    : height;

                  return (
                    <div
                      key={reservation.id}
                      className={`absolute left-1 right-1 rounded-md px-2 py-1 text-white text-xs cursor-move transition-all ${
                        isDraggingThis ? 'ring-2 ring-yellow-400 z-10' : ''
                      }`}
                      style={{
                        top: `${displayTop}px`,
                        height: `${Math.max(displayHeight, 24)}px`,
                        backgroundColor: getStatusColor(reservation.status),
                      }}
                      onMouseDown={(e) => handleMouseDown(e, reservation.id, 'move')}
                    >
                      <div className="font-medium truncate">{reservation.user_name}</div>
                      <div className="opacity-80">
                        {displayStart} - {displayEnd}
                      </div>
                      <div className="text-[10px] opacity-70">
                        {getStatusText(reservation.status)}
                      </div>

                      {isAdmin && (
                        <>
                          <div
                            className="absolute top-0 left-0 right-0 h-2 cursor-ns-resize hover:bg-white/30 rounded-t-md"
                            onMouseDown={(e) => handleMouseDown(e, reservation.id, 'resize-start')}
                          />
                          <div
                            className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize hover:bg-white/30 rounded-b-md"
                            onMouseDown={(e) => handleMouseDown(e, reservation.id, 'resize-end')}
                          />
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 border-t bg-gray-50">
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded" style={{ backgroundColor: '#3b82f6' }} />
            <span>已确认</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded" style={{ backgroundColor: '#f59e0b' }} />
            <span>待确认</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded" style={{ backgroundColor: '#10b981' }} />
            <span>已签到</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded" style={{ backgroundColor: '#6b7280' }} />
            <span>已完成</span>
          </div>
        </div>
        {isAdmin && (
          <p className="mt-2 text-xs text-gray-500">
            💡 提示：管理员可以拖拽预约块调整时间，拖动上下边缘调整时长
          </p>
        )}
      </div>
    </div>
  );
}
