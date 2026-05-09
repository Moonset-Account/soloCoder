import type { CourseType } from '../types';

interface CourseTypeBadgeProps {
  type: CourseType;
}

const typeConfig: Record<CourseType, { label: string; className: string }> = {
  piano: { label: '钢琴', className: 'badge-primary' },
  guitar: { label: '吉他', className: 'badge-success' },
  violin: { label: '小提琴', className: 'badge-warning' },
  vocals: { label: '声乐', className: 'badge-danger' },
  drums: { label: '架子鼓', className: 'badge-primary' },
  other: { label: '其他', className: 'badge-gray' }
};

export default function CourseTypeBadge({ type }: CourseTypeBadgeProps) {
  const config = typeConfig[type] || { label: type, className: 'badge-gray' };
  
  return (
    <span className={`badge ${config.className}`}>
      {config.label}
    </span>
  );
}
