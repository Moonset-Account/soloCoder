import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import type { Reservation, Seat, User } from '../src/types';
import ReservationCalendar from '../src/components/ReservationCalendar';
import CreateReservationForm from '../src/components/CreateReservationForm';
import AdminDashboard from '../src/components/AdminDashboard';

function App() {
  const [seats, setSeats] = useState<Seat[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [reservations, setReservations] = useState<(Reservation & { seat_name?: string; user_name?: string })[]>([]);
  const [powerStatuses, setPowerStatuses] = useState<Record<number, boolean>>({});
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const appElement = document.getElementById('app');
    if (appElement) {
      const seatsData = appElement.getAttribute('data-seats');
      const usersData = appElement.getAttribute('data-users');
      const reservationsData = appElement.getAttribute('data-reservations');
      const powerStatusesData = appElement.getAttribute('data-power-statuses');

      if (seatsData) setSeats(JSON.parse(seatsData));
      if (usersData) setUsers(JSON.parse(usersData));
      if (reservationsData) setReservations(JSON.parse(reservationsData));
      if (powerStatusesData) setPowerStatuses(JSON.parse(powerStatusesData));
    }

    const viewModeSelect = document.getElementById('viewMode') as HTMLSelectElement;
    if (viewModeSelect) {
      viewModeSelect.addEventListener('change', (e) => {
        setIsAdmin((e.target as HTMLSelectElement).value === 'admin');
      });
    }
  }, []);

  const fetchReservations = async () => {
    try {
      const response = await fetch(`/api/reservations?date=${selectedDate}`);
      const data = await response.json();
      if (data.success) {
        setReservations(data.data);
      }
    } catch (e) {
      console.error('获取预约列表失败', e);
    }
  };

  const handleCreateReservation = async (data: {
    seatId: number;
    userId: number;
    date: string;
    startTime: string;
    endTime: string;
  }) => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await response.json();

      if (result.success) {
        setSuccess('预约创建成功！');
        fetchReservations();
      } else {
        setError(result.error || '创建失败');
      }
    } catch (e) {
      setError('创建预约失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleReservationUpdate = async (reservationId: number, startTime: string, endTime: string) => {
    try {
      const response = await fetch('/api/reservations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservationId, startTime, endTime }),
      });
      const result = await response.json();

      if (result.success) {
        setSuccess('预约时间更新成功！');
        fetchReservations();
      } else {
        setError(result.error || '更新失败');
      }
    } catch (e) {
      setError('更新预约失败，请重试');
    }
  };

  const handleStatusChange = async (reservationId: number, status: string) => {
    try {
      const response = await fetch('/api/reservations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservationId, status }),
      });
      const result = await response.json();

      if (result.success) {
        setSuccess('状态更新成功！');
        fetchReservations();
      } else {
        setError(result.error || '更新失败');
      }
    } catch (e) {
      setError('更新状态失败，请重试');
    }
  };

  const handlePowerControl = async (seatId: number, isOn: boolean) => {
    try {
      const response = await fetch('/api/power', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seatId, isOn }),
      });
      const result = await response.json();

      if (result.success) {
        setPowerStatuses((prev) => ({ ...prev, [seatId]: isOn }));
        setSuccess(`电源已${isOn ? '开启' : '关闭'}！`);
      } else {
        setError(result.error || '控制失败');
      }
    } catch (e) {
      setError('电源控制失败，请重试');
    }
  };

  return (
    <div className="space-y-8">
      {(error || success) && (
        <div
          className={`p-4 rounded-lg ${
            error ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-green-50 border border-green-200 text-green-700'
          }`}
        >
          {error || success}
        </div>
      )}

      {isAdmin ? (
        <>
          <AdminDashboard
            reservations={reservations}
            seats={seats}
            onStatusChange={handleStatusChange}
            onPowerControl={handlePowerControl}
            powerStatuses={powerStatuses}
          />
          <ReservationCalendar
            reservations={reservations}
            seats={seats}
            selectedDate={selectedDate}
            onDateChange={(date) => {
              setSelectedDate(date);
              fetchReservations();
            }}
            onReservationUpdate={handleReservationUpdate}
            isAdmin={true}
          />
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <CreateReservationForm
              seats={seats}
              users={users}
              onSubmit={handleCreateReservation}
              loading={loading}
              error={error}
            />
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">使用说明</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• 选择座位、用户和时间段进行预约</li>
                <li>• 预约时间必须在 08:00-22:00 之间</li>
                <li>• 单次预约时长 30 分钟到 8 小时</li>
                <li>• 系统会自动检测时段冲突</li>
                <li>• 带 ⚡ 标记的座位支持电源控制</li>
              </ul>
            </div>
          </div>
          <ReservationCalendar
            reservations={reservations}
            seats={seats}
            selectedDate={selectedDate}
            onDateChange={(date) => {
              setSelectedDate(date);
              fetchReservations();
            }}
            isAdmin={false}
          />
        </>
      )}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('app')!);
root.render(<App />);
