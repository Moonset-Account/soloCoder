import dayjs from 'dayjs';

export type AlertLevel = 'INFO' | 'WARNING' | 'DANGER';
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
export type SessionStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type Role = 'ADMIN' | 'STAFF';

export function formatDate(date: Date | string): string {
  return dayjs(date).format('YYYY-MM-DD');
}

export function formatDateTime(date: Date | string): string {
  return dayjs(date).format('YYYY-MM-DD HH:mm');
}

export function formatNumber(num: number | null | undefined, decimals: number = 1): string {
  if (num === null || num === undefined) return '-';
  return num.toFixed(decimals);
}

export function getAlertLevelColor(level: AlertLevel | string): string {
  switch (level) {
    case 'DANGER': return 'text-red-600 bg-red-100';
    case 'WARNING': return 'text-yellow-600 bg-yellow-100';
    case 'INFO': return 'text-blue-600 bg-blue-100';
    default: return 'text-gray-600 bg-gray-100';
  }
}

export function getAlertLevelLabel(level: AlertLevel | string): string {
  switch (level) {
    case 'DANGER': return '危险';
    case 'WARNING': return '警告';
    case 'INFO': return '信息';
    default: return '未知';
  }
}

export function getAlertStatusColor(status: AlertStatus | string): string {
  switch (status) {
    case 'OPEN': return 'text-red-600 bg-red-100';
    case 'ACKNOWLEDGED': return 'text-yellow-600 bg-yellow-100';
    case 'RESOLVED': return 'text-green-600 bg-green-100';
    default: return 'text-gray-600 bg-gray-100';
  }
}

export function getAlertStatusLabel(status: AlertStatus | string): string {
  switch (status) {
    case 'OPEN': return '未处理';
    case 'ACKNOWLEDGED': return '已确认';
    case 'RESOLVED': return '已解决';
    default: return '未知';
  }
}

export function getSessionStatusColor(status: SessionStatus | string): string {
  switch (status) {
    case 'COMPLETED': return 'text-green-600 bg-green-100';
    case 'IN_PROGRESS': return 'text-blue-600 bg-blue-100';
    case 'SCHEDULED': return 'text-gray-600 bg-gray-100';
    case 'CANCELLED': return 'text-red-600 bg-red-100';
    case 'NO_SHOW': return 'text-orange-600 bg-orange-100';
    default: return 'text-gray-600 bg-gray-100';
  }
}

export function getSessionStatusLabel(status: SessionStatus | string): string {
  switch (status) {
    case 'COMPLETED': return '已完成';
    case 'IN_PROGRESS': return '进行中';
    case 'SCHEDULED': return '已预约';
    case 'CANCELLED': return '已取消';
    case 'NO_SHOW': return '未到场';
    default: return '未知';
  }
}

export function calculateBMI(heightCm: number, weightKg: number): number {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

export function getBMIStatus(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: '偏瘦', color: 'text-blue-600' };
  if (bmi < 24) return { label: '正常', color: 'text-green-600' };
  if (bmi < 28) return { label: '超重', color: 'text-yellow-600' };
  return { label: '肥胖', color: 'text-red-600' };
}

export function calculateChange(oldValue: number, newValue: number): { change: number; changePct: number } {
  const change = newValue - oldValue;
  const changePct = oldValue !== 0 ? (change / oldValue) * 100 : 0;
  return { change, changePct };
}

export function getMetricLabel(key: string): string {
  const labels: Record<string, string> = {
    heightCm: '身高',
    weightKg: '体重',
    bodyFatPct: '体脂率',
    muscleMass: '肌肉质量',
    waterPct: '水分率',
    bmr: '基础代谢',
    bmi: 'BMI',
    waistCm: '腰围',
    hipCm: '臀围',
    chestCm: '胸围',
    armCm: '臂围',
    thighCm: '腿围'
  };
  return labels[key] || key;
}

export function getMetricUnit(key: string): string {
  const units: Record<string, string> = {
    heightCm: 'cm',
    weightKg: 'kg',
    bodyFatPct: '%',
    muscleMass: 'kg',
    waterPct: '%',
    bmr: 'kcal',
    bmi: '',
    waistCm: 'cm',
    hipCm: 'cm',
    chestCm: 'cm',
    armCm: 'cm',
    thighCm: 'cm'
  };
  return units[key] || '';
}
