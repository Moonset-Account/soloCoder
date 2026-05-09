import { useState, useEffect } from 'react';
import type { CourseType } from '../types';
import CourseTypeBadge from './CourseTypeBadge';

interface StatsDashboardProps {
  date: string;
}

interface StatsData {
  totalCourses: number;
  totalEnrolled: number;
  checkedIn: number;
  absent: number;
  pending: number;
  byCourseType: Record<string, { total: number; checkedIn: number; absent: number }>;
}

export default function StatsDashboard({ date }: StatsDashboardProps) {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'chart'>('cards');

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/stats?date=${date}`);
        const result = await response.json();
        if (response.ok) {
          setStats(result.data);
        } else {
          setError(result.error || '获取统计数据失败');
        }
      } catch (err) {
        setError('网络请求失败，请稍后重试');
      } finally {
        setLoading(false);
      }
    };

    if (date) {
      fetchStats();
    }
  }, [date]);

  if (loading) {
    return (
      <div className="card">
        <div className="card-body">
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <div className="spinner"></div>
            <p style={{ marginTop: '1rem', color: 'var(--gray-500)' }}>加载统计数据中...</p>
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

  if (!stats) {
    return null;
  }

  const attendanceRate = stats.totalEnrolled > 0 
    ? ((stats.checkedIn / stats.totalEnrolled) * 100).toFixed(1) 
    : '0';

  const typeLabels: Record<string, string> = {
    piano: '钢琴',
    guitar: '吉他',
    violin: '小提琴',
    vocals: '声乐',
    drums: '架子鼓',
    other: '其他'
  };

  const maxBarHeight = Math.max(
    ...Object.values(stats.byCourseType).map(t => t.total),
    1
  );

  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">今日课程数</div>
          <div className="value">{stats.totalCourses}</div>
          <div className="change positive">📅 {date}</div>
        </div>
        <div className="stat-card">
          <div className="label">总报名人次</div>
          <div className="value">{stats.totalEnrolled}</div>
          <div className="change positive">
            出勤率 {attendanceRate}%
          </div>
        </div>
        <div className="stat-card">
          <div className="label">已签到</div>
          <div className="value" style={{ color: 'var(--success-color)' }}>{stats.checkedIn}</div>
          <div className="change positive">
            {stats.totalEnrolled > 0 ? `占比 ${((stats.checkedIn / stats.totalEnrolled) * 100).toFixed(1)}%` : '-'}
          </div>
        </div>
        <div className="stat-card">
          <div className="label">缺勤</div>
          <div className="value" style={{ color: 'var(--danger-color)' }}>{stats.absent}</div>
          <div className="change negative">
            {stats.totalEnrolled > 0 ? `占比 ${((stats.absent / stats.totalEnrolled) * 100).toFixed(1)}%` : '-'}
          </div>
        </div>
        <div className="stat-card">
          <div className="label">待签到</div>
          <div className="value" style={{ color: 'var(--warning-color)' }}>{stats.pending}</div>
          <div className="change">
            {stats.totalEnrolled > 0 ? `占比 ${((stats.pending / stats.totalEnrolled) * 100).toFixed(1)}%` : '-'}
          </div>
        </div>
      </div>

      {Object.keys(stats.byCourseType).length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>按课程类型统计</h2>
            <div className="view-toggle">
              <button
                className={viewMode === 'cards' ? 'active' : ''}
                onClick={() => setViewMode('cards')}
              >
                卡片视图
              </button>
              <button
                className={viewMode === 'chart' ? 'active' : ''}
                onClick={() => setViewMode('chart')}
              >
                图表视图
              </button>
            </div>
          </div>
          <div className="card-body">
            {viewMode === 'cards' ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                {Object.entries(stats.byCourseType).map(([type, data]) => {
                  const rate = data.total > 0 ? ((data.checkedIn / data.total) * 100).toFixed(1) : '0';
                  return (
                    <div key={type} className="card" style={{ margin: 0 }}>
                      <div className="card-body" style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                          <CourseTypeBadge type={type as CourseType} />
                          <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                            出勤率 {rate}%
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem' }}>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>总人数</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{data.total}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>已签到</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--success-color)' }}>{data.checkedIn}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>缺勤</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--danger-color)' }}>{data.absent}</div>
                          </div>
                        </div>
                        <div className="progress-bar">
                          <div
                            className="progress"
                            style={{
                              width: `${rate}%`,
                              backgroundColor: Number(rate) >= 80 ? 'var(--success-color)' : Number(rate) >= 50 ? 'var(--warning-color)' : 'var(--danger-color)'
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="chart-container" style={{ marginTop: '2rem' }}>
                {Object.entries(stats.byCourseType).map(([type, data]) => {
                  const checkedInHeight = maxBarHeight > 0 ? (data.checkedIn / maxBarHeight) * 180 : 0;
                  const absentHeight = maxBarHeight > 0 ? (data.absent / maxBarHeight) * 180 : 0;
                  
                  return (
                    <div key={type} style={{ 
                      flex: 1, 
                      display: 'flex', 
                      flexDirection: 'column', 
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600 }}>{data.checkedIn + data.absent}</div>
                      <div style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '180px' }}>
                        <div
                          style={{
                            width: '20px',
                            height: `${checkedInHeight}px`,
                            backgroundColor: 'var(--success-color)',
                            borderRadius: '2px 2px 0 0',
                            minHeight: '2px',
                            transition: 'height 0.3s'
                          }}
                          title={`已签到: ${data.checkedIn}`}
                        ></div>
                        <div
                          style={{
                            width: '20px',
                            height: `${absentHeight}px`,
                            backgroundColor: 'var(--danger-color)',
                            borderRadius: '2px 2px 0 0',
                            minHeight: '2px',
                            transition: 'height 0.3s'
                          }}
                          title={`缺勤: ${data.absent}`}
                        ></div>
                      </div>
                      <div style={{ fontSize: '0.625rem', color: 'var(--gray-600)', marginTop: '0.5rem' }}>
                        {typeLabels[type] || type}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="card-footer" style={{ 
            padding: '0.75rem 1.25rem', 
            borderTop: '1px solid var(--gray-200)',
            display: 'flex',
            gap: '1rem',
            fontSize: '0.75rem',
            color: 'var(--gray-600)'
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span style={{ width: '12px', height: '12px', backgroundColor: 'var(--success-color)', borderRadius: '2px' }}></span>
              已签到
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span style={{ width: '12px', height: '12px', backgroundColor: 'var(--danger-color)', borderRadius: '2px' }}></span>
              缺勤
            </span>
          </div>
        </div>
      )}
    </>
  );
}
