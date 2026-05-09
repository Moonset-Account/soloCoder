import type { AttendanceStatus } from '../types';

interface StatusBadgeProps {
  status: AttendanceStatus;
}

const statusConfig: Record<AttendanceStatus, { label: string; className: string }> = {
  scheduled: { label: '待签到', className: 'badge-primary' },
  checked_in: { label: '已签到', className: 'badge-success' },
  absent: { label: '缺勤', className: 'badge-danger' },
  cancelled: { label: '已取消', className: 'badge-gray' },
  makeup: { label: '补课', className: 'badge-warning' }
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] || { label: status, className: 'badge-gray' };
  
  return (
    <span className={`badge ${config.className}`}>
      {config.label}
    </span>
  );
}
