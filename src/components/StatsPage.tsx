import { useState } from 'react';
import StatsDashboard from './StatsDashboard';

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export default function StatsPage() {
  const [selectedDate, setSelectedDate] = useState(formatDate(new Date()));

  const quickDates = [
    { label: '今天', value: formatDate(new Date()) },
    { label: '昨天', value: formatDate(addDays(new Date(), -1)) },
    { label: '前天', value: formatDate(addDays(new Date(), -2)) },
    { label: '7天前', value: formatDate(addDays(new Date(), -7)) }
  ];

  return (
    <div>
      <div className="page-header" style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h1>出勤统计与运营反馈</h1>
          <p>查看出勤数据、分析运营效果、追踪缺勤情况</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            {quickDates.map(d => (
              <button
                key={d.value}
                className={`btn ${selectedDate === d.value ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                onClick={() => setSelectedDate(d.value)}
              >
                {d.label}
              </button>
            ))}
          </div>
          <input
            type="date"
            className="form-control"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{ width: 'auto' }}
          />
        </div>
      </div>

      <StatsDashboard date={selectedDate} />
    </div>
  );
}
