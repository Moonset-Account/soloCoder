import React, { useState, useEffect } from 'react';
import type { Seat, User } from '../types';

interface CreateReservationFormProps {
  seats: Seat[];
  users: User[];
  onSubmit: (data: {
    seatId: number;
    userId: number;
    date: string;
    startTime: string;
    endTime: string;
  }) => void;
  loading?: boolean;
  error?: string;
}

export default function CreateReservationForm({
  seats,
  users,
  onSubmit,
  loading = false,
  error,
}: CreateReservationFormProps) {
  const [seatId, setSeatId] = useState('');
  const [userId, setUserId] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [conflictError, setConflictError] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!startTime || !endTime) return;

    const start = new Date(`2000-01-01T${startTime}`);
    const end = new Date(`2000-01-01T${endTime}`);
    const duration = (end.getTime() - start.getTime()) / (1000 * 60);

    if (start >= end) {
      setValidationError('结束时间必须晚于开始时间');
    } else if (duration < 30) {
      setValidationError('预约时长至少为 30 分钟');
    } else if (duration > 8 * 60) {
      setValidationError('单次预约最长为 8 小时');
    } else {
      setValidationError('');
    }
  }, [startTime, endTime]);

  useEffect(() => {
    if (!seatId || !date || !startTime || !endTime) return;

    const checkConflict = async () => {
      try {
        const params = new URLSearchParams({
          seatId,
          date,
          startTime,
          endTime,
        });
        const response = await fetch(`/api/conflict?${params}`);
        const data = await response.json();
        if (data.success && data.data.hasConflict) {
          setConflictError('该时段已被预约，请选择其他时间');
        } else {
          setConflictError('');
        }
      } catch (e) {
        console.error('冲突检测失败', e);
      }
    };

    const timer = setTimeout(checkConflict, 300);
    return () => clearTimeout(timer);
  }, [seatId, date, startTime, endTime]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validationError || conflictError) return;

    onSubmit({
      seatId: Number(seatId),
      userId: Number(userId),
      date,
      startTime,
      endTime,
    });
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-6">新建预约</h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              选择座位
            </label>
            <select
              value={seatId}
              onChange={(e) => setSeatId(e.target.value)}
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">请选择座位</option>
              {seats.map((seat) => (
                <option key={seat.id} value={seat.id}>
                  {seat.name} - {seat.zone}
                  {seat.has_power_socket && ' ⚡'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              预约用户
            </label>
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">请选择用户</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              预约日期
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              min={today}
              className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                开始时间
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                min="08:00"
                max="22:00"
                step="1800"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                结束时间
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                min="08:00"
                max="22:00"
                step="1800"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
          </div>
        </div>

        {(validationError || conflictError || error) && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">
              {validationError || conflictError || error}
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !!validationError || !!conflictError}
          className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? '提交中...' : '创建预约'}
        </button>
      </form>
    </div>
  );
}
