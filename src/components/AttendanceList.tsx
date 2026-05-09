import { useState, useEffect, useCallback } from 'react';
import type { Attendance, AttendanceStatus } from '../types';
import StatusBadge from './StatusBadge';

interface AttendanceListProps {
  courseId: number | null;
  onRefresh?: () => void;
}

export default function AttendanceList({ courseId, onRefresh }: AttendanceListProps) {
  const [attendances, setAttendances] = useState<(Attendance & { studentName: string; studentPhone: string })[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<AttendanceStatus | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | 'all'>('all');

  const fetchAttendances = useCallback(async () => {
    if (!courseId) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/attendances?courseId=${courseId}`);
      const result = await response.json();
      if (response.ok) {
        setAttendances(result.data || []);
      } else {
        setError(result.error || '获取签到记录失败');
      }
    } catch (err) {
      setError('网络请求失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchAttendances();
  }, [fetchAttendances]);

  const updateStatus = async (attendanceId: number, status: AttendanceStatus, notes?: string) => {
    try {
      const response = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendanceId, status, notes })
      });
      const result = await response.json();
      if (response.ok) {
        await fetchAttendances();
        if (onRefresh) onRefresh();
      } else {
        alert(result.error || '操作失败');
      }
    } catch (err) {
      alert('网络请求失败，请稍后重试');
    }
  };

  const handleQuickAction = (attendanceId: number, action: 'checkin' | 'absent' | 'pending') => {
    const statusMap: Record<string, AttendanceStatus> = {
      checkin: 'checked_in',
      absent: 'absent',
      pending: 'scheduled'
    };
    updateStatus(attendanceId, statusMap[action]);
  };

  if (!courseId) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="empty-state">
            <div className="icon">👈</div>
            <h3>请选择课程</h3>
            <p>从左侧课程列表中选择一个课程查看签到记录</p>
          </div>
        </div>
      </div>
    );
  }

  const filteredAttendances = attendances.filter(a => 
    filter === 'all' || a.status === filter
  );

  const stats = {
    total: attendances.length,
    checkedIn: attendances.filter(a => a.status === 'checked_in').length,
    absent: attendances.filter(a => a.status === 'absent').length,
    pending: attendances.filter(a => a.status === 'scheduled').length
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-body">
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="spinner"></div>
            <p style={{ marginTop: '0.5rem', color: 'var(--gray-500)' }}>加载签到记录中...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="alert alert-error">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h2 style={{ marginBottom: '0.25rem' }}>签到记录</h2>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="badge badge-primary">共 {stats.total} 人</span>
            <span className="badge badge-success">已签到 {stats.checkedIn}</span>
            <span className="badge badge-danger">缺勤 {stats.absent}</span>
            <span className="badge badge-warning">待签到 {stats.pending}</span>
          </div>
        </div>
        <div className="view-toggle">
          <button
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            全部
          </button>
          <button
            className={filter === 'scheduled' ? 'active' : ''}
            onClick={() => setFilter('scheduled')}
          >
            待签到
          </button>
          <button
            className={filter === 'checked_in' ? 'active' : ''}
            onClick={() => setFilter('checked_in')}
          >
            已签到
          </button>
          <button
            className={filter === 'absent' ? 'active' : ''}
            onClick={() => setFilter('absent')}
          >
            缺勤
          </button>
        </div>
      </div>
      <div className="card-body" style={{ padding: 0 }}>
        {filteredAttendances.length === 0 ? (
          <div style={{ padding: '2rem' }}>
            <div className="empty-state">
              <div className="icon">📋</div>
              <h3>暂无记录</h3>
              <p>当前筛选条件下没有签到记录</p>
            </div>
          </div>
        ) : (
          <div style={{ display: 'table', width: '100%' }}>
            <div style={{ display: 'table-row', background: 'var(--gray-50)' }}>
              <div style={{ display: 'table-cell', padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-600)', borderBottom: '1px solid var(--gray-200)' }}>学员</div>
              <div style={{ display: 'table-cell', padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-600)', borderBottom: '1px solid var(--gray-200)' }}>电话</div>
              <div style={{ display: 'table-cell', padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-600)', borderBottom: '1px solid var(--gray-200)' }}>状态</div>
              <div style={{ display: 'table-cell', padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-600)', borderBottom: '1px solid var(--gray-200)' }}>签到时间</div>
              <div style={{ display: 'table-cell', padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--gray-600)', borderBottom: '1px solid var(--gray-200)' }}>操作</div>
            </div>
            {filteredAttendances.map((attendance) => (
              <div key={attendance.id} style={{ display: 'table-row' }}>
                <div style={{ display: 'table-cell', padding: '0.75rem 1rem', borderBottom: '1px solid var(--gray-200)', fontWeight: 500 }}>
                  {attendance.studentName}
                </div>
                <div style={{ display: 'table-cell', padding: '0.75rem 1rem', borderBottom: '1px solid var(--gray-200)', color: 'var(--gray-600)', fontSize: '0.875rem' }}>
                  {attendance.studentPhone}
                </div>
                <div style={{ display: 'table-cell', padding: '0.75rem 1rem', borderBottom: '1px solid var(--gray-200)' }}>
                  <StatusBadge status={attendance.status} />
                </div>
                <div style={{ display: 'table-cell', padding: '0.75rem 1rem', borderBottom: '1px solid var(--gray-200)', color: 'var(--gray-600)', fontSize: '0.875rem' }}>
                  {attendance.signedInAt || '-'}
                </div>
                <div style={{ display: 'table-cell', padding: '0.75rem 1rem', borderBottom: '1px solid var(--gray-200)' }}>
                  <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                    {attendance.status !== 'checked_in' && (
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => handleQuickAction(attendance.id, 'checkin')}
                      >
                        签到
                      </button>
                    )}
                    {attendance.status !== 'absent' && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleQuickAction(attendance.id, 'absent')}
                      >
                        缺勤
                      </button>
                    )}
                    {attendance.status !== 'scheduled' && (
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleQuickAction(attendance.id, 'pending')}
                      >
                        重置
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
