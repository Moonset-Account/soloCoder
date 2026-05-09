export const formatDate = (date: Date | string | null | undefined): string => {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
};

export const formatDateTime = (date: Date | string | null | undefined): string => {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatFileSize = (bytes: number | null | undefined): string => {
  if (!bytes) return '-';
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(unitIndex > 0 ? 1 : 0)} ${units[unitIndex]}`;
};

export const getStatusBadgeClass = (status: string): string => {
  const map: Record<string, string> = {
    DRAFT: 'badge-secondary',
    SUBMITTED: 'badge-warning',
    APPROVED: 'badge-success',
    REJECTED: 'badge-danger',
    NEEDS_REVIEW: 'badge-info',
    NOT_STARTED: 'badge-secondary',
    IN_PROGRESS: 'badge-primary',
    COMPLETED: 'badge-success',
    DELAYED: 'badge-danger',
    NEEDS_ATTENTION: 'badge-warning',
    PENDING: 'badge-warning',
    RESOLVED: 'badge-success',
    CLOSED: 'badge-secondary',
    REOPENED: 'badge-danger',
    INTERNAL: 'badge-primary',
    EXTERNAL: 'badge-info',
  };
  return map[status] || 'badge-secondary';
};

export const getStatusText = (status: string): string => {
  const map: Record<string, string> = {
    DRAFT: '草稿',
    SUBMITTED: '已提交',
    APPROVED: '已通过',
    REJECTED: '已拒绝',
    NEEDS_REVIEW: '待审核',
    NOT_STARTED: '未开始',
    IN_PROGRESS: '进行中',
    COMPLETED: '已完成',
    DELAYED: '已延期',
    NEEDS_ATTENTION: '需关注',
    PENDING: '待处理',
    RESOLVED: '已解决',
    CLOSED: '已关闭',
    REOPENED: '已重新打开',
    INTERNAL: '内部用户',
    EXTERNAL: '外部用户',
    IMAGE: '图片',
    VIDEO: '视频',
    DOCUMENT: '文档',
  };
  return map[status] || status;
};

export const getRoleText = (role: string): string => {
  return role === 'INTERNAL' ? '内部用户' : '外部用户';
};

export const validateRequired = (value: string | undefined | null): string | null => {
  if (!value || value.trim() === '') {
    return '此字段为必填项';
  }
  return null;
};

export const validateEmail = (value: string | undefined | null): string | null => {
  if (!value || value.trim() === '') {
    return '此字段为必填项';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(value)) {
    return '请输入有效的邮箱地址';
  }
  return null;
};

export const validatePhone = (value: string | undefined | null): string | null => {
  if (!value || value.trim() === '') {
    return null;
  }
  const phoneRegex = /^1[3-9]\d{9}$/;
  if (!phoneRegex.test(value)) {
    return '请输入有效的手机号码';
  }
  return null;
};

export const cn = (...classes: (string | undefined | null | false)[]): string => {
  return classes.filter(Boolean).join(' ');
};

export const delay = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

export const generateId = (): string => {
  return `id-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};
