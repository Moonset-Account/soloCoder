import React, { useState } from 'react';
import type { Reservation, Seat } from '../types';
import { getStatusText, getStatusColor } from '../lib/reservation-service';

interface AdminDashboardProps {
  reservations: (Reservation & { seat_name?: string; user_name?: string })[];
  seats: Seat[];
  onStatusChange: (reservationId: number, status: string) => void;
  onPowerControl: (seatId: number, isOn: boolean) => void;
  powerStatuses: Record<number, boolean>;
}

export default function AdminDashboard({
  reservations,
  seats,
  onStatusChange,
  onPowerControl,
  powerStatuses,
}: AdminDashboardProps) {
  const [filterStatus, setFilterStatus] = useState('all');

  const today = new Date().toISOString().split('T')[0];
  const todayReservations = reservations.filter((r) => r.date === today);

  const filteredReservations = filterStatus === 'all'
    ? todayReservations
    : todayReservations.filter((r) => r.status === filterStatus);

  const stats = {
    total: todayReservations.length,
    pending: todayReservations.filter((r) => r.status === 'pending').length,
    confirmed: todayReservations.filter((r) => r.status === 'confirmed').length,
    checkedIn: todayReservations.filter((r) => r.status === 'checked_in').length,
    completed: todayReservations.filter((r) => r.status === 'completed').length,
  };

  const nextActions = (status: string) => {
    switch (status) {
      case 'pending':
        return ['confirmed', 'cancelled'];
      case 'confirmed':
        return ['checked_in', 'cancelled'];
      case 'checked_in':
        return ['completed', 'cancelled'];
      default:
        return [];
    }
  };

  const actionText = (action: string) => {
    switch (action) {
      case 'confirmed':
        return '确认';
      case 'checked_in':
        return '签到';
      case 'completed':
        return '完成';
      case 'cancelled':
        return '取消';
      default:
        return action;
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg p-4 shadow">
          <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
          <div className="text-sm text-gray-500">今日预约</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow">
          <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
          <div className="text-sm text-gray-500">待确认</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow">
          <div className="text-2xl font-bold text-blue-600">{stats.confirmed}</div>
          <div className="text-sm text-gray-500">已确认</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow">
          <div className="text-2xl font-bold text-green-600">{stats.checkedIn}</div>
          <div className="text-sm text-gray-500">进行中</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow">
          <div className="text-2xl font-bold text-gray-600">{stats.completed}</div>
          <div className="text-sm text-gray-500">已完成</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="text-lg font-semibold text-gray-800">电源远程控制</h3>
          </div>
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {seats.map((seat) => (
              <div
                key={seat.id}
                className="p-3 border rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
              >
                <div className="font-medium text-gray-800 text-sm">{seat.name}</div>
                <div className="text-xs text-gray-500 mb-2">{seat.zone}</div>
                {seat.has_power_socket ? (
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        powerStatuses[seat.id]
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {powerStatuses[seat.id] ? '已通电' : '已断电'}
                    </span>
                    <button
                      onClick={() => onPowerControl(seat.id, !powerStatuses[seat.id])}
                      className={`text-xs px-2 py-1 rounded transition-colors ${
                        powerStatuses[seat.id]
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                    >
                      {powerStatuses[seat.id] ? '断电' : '通电'}
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-gray-400">无电源接口</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="p-4 border-b flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-800">今日预约管理</h3>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="text-sm px-2 py-1 border rounded"
            >
              <option value="all">全部</option>
              <option value="pending">待确认</option>
              <option value="confirmed">已确认</option>
              <option value="checked_in">进行中</option>
              <option value="completed">已完成</option>
              <option value="cancelled">已取消</option>
            </select>
          </div>
          <div className="divide-y max-h-[400px] overflow-y-auto">
            {filteredReservations.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                暂无预约记录
              </div>
            ) : (
              filteredReservations.map((reservation) => (
                <div key={reservation.id} className="p-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-800">
                          {reservation.user_name}
                        </span>
                        <span
                          className="text-xs px-2 py-0.5 rounded text-white"
                          style={{ backgroundColor: getStatusColor(reservation.status) }}
                        >
                          {getStatusText(reservation.status)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {reservation.seat_name} · {reservation.start_time}-{reservation.end_time}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {nextActions(reservation.status).map((action) => (
                        <button
                          key={action}
                          onClick={() => onStatusChange(reservation.id, action)}
                          className={`text-xs px-2 py-1 rounded transition-colors ${
                            action === 'cancelled'
                              ? 'bg-red-100 text-red-700 hover:bg-red-200'
                              : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                          }`}
                        >
                          {actionText(action)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
