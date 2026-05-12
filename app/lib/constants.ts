export const BUILDINGS = ["1号楼", "2号楼", "3号楼", "4号楼", "5号楼"];

export const FLOORS = [1, 2, 3, 4, 5, 6];

export const ANOMALY_TYPES = [
  { value: "overcurrent", label: "过流异常" },
  { value: "voltage_fluctuation", label: "电压波动" },
  { value: "harmonic", label: "谐波畸变" },
  { value: "unstable", label: "电流不稳定" },
] as const;

export const ALERT_SEVERITY = [
  { value: "low", label: "低", color: "bg-gray-100 text-gray-700" },
  { value: "medium", label: "中", color: "bg-warning-100 text-warning-700" },
  { value: "high", label: "高", color: "bg-danger-100 text-danger-700" },
  { value: "critical", label: "紧急", color: "bg-danger-600 text-white" },
] as const;

export const RECORD_STATUS = [
  { value: "pending", label: "待处理", color: "bg-warning-100 text-warning-700" },
  { value: "confirmed", label: "已确认", color: "bg-danger-100 text-danger-700" },
  { value: "resolved", label: "已处理", color: "bg-success-100 text-success-700" },
  { value: "false_alarm", label: "误报", color: "bg-gray-100 text-gray-700" },
] as const;

export const TIME_RANGES = [
  { value: "1h", label: "最近1小时" },
  { value: "6h", label: "最近6小时" },
  { value: "24h", label: "最近24小时" },
  { value: "7d", label: "最近7天" },
  { value: "30d", label: "最近30天" },
] as const;
