export const batchStatusConfig: Record<
  string,
  { label: string; className: string }
> = {
  IN_STOCK: { label: "在库", className: "bg-green-100 text-green-800" },
  LOW_STOCK: { label: "库存低", className: "bg-yellow-100 text-yellow-800" },
  OUT_OF_STOCK: { label: "已用完", className: "bg-red-100 text-red-800" },
  EXPIRED: { label: "已过期", className: "bg-slate-200 text-slate-600" },
  FROZEN: { label: "冻结", className: "bg-purple-100 text-purple-800" },
};

export const receiptStatusConfig: Record<
  string,
  { label: string; className: string }
> = {
  DRAFT: { label: "草稿", className: "bg-slate-100 text-slate-600" },
  SUBMITTED: { label: "已提交", className: "bg-blue-100 text-blue-800" },
  APPROVED: { label: "已批准", className: "bg-green-100 text-green-800" },
  REJECTED: { label: "已拒绝", className: "bg-red-100 text-red-800" },
  COMPLETED: { label: "已完成", className: "bg-emerald-100 text-emerald-800" },
  CANCELLED: { label: "已取消", className: "bg-slate-200 text-slate-500" },
};

export const stockChangeTypeConfig: Record<
  string,
  { label: string; className: string; sign: string }
> = {
  INBOUND: { label: "入库", className: "text-green-600", sign: "+" },
  OUTBOUND: { label: "出库", className: "text-red-600", sign: "-" },
  ADJUSTMENT: { label: "调整", className: "text-slate-600", sign: "" },
  TRANSFER: { label: "调拨", className: "text-blue-600", sign: "" },
  RETURN: { label: "退库", className: "text-teal-600", sign: "+" },
};

export const alertLevelConfig: Record<
  string,
  { label: string; className: string; icon: string }
> = {
  INFO: { label: "信息", className: "bg-blue-100 text-blue-800", icon: "ℹ️" },
  WARNING: { label: "警告", className: "bg-yellow-100 text-yellow-800", icon: "⚠️" },
  CRITICAL: { label: "严重", className: "bg-red-100 text-red-800", icon: "🚨" },
};

export const alertTypeConfig: Record<string, { label: string }> = {
  LOW_STOCK: { label: "库存不足" },
  OUT_OF_STOCK: { label: "缺货" },
  HIGH_CONSUMPTION: { label: "高消耗" },
  EXPIRING_SOON: { label: "即将过期" },
  ABNORMAL_LOSS: { label: "异常损耗" },
};

export const materialCategoryConfig: Record<string, { label: string; color: string }> = {
  STEEL: { label: "钢材", color: "bg-slate-500" },
  ALUMINUM: { label: "铝材", color: "bg-gray-400" },
  COPPER: { label: "铜材", color: "bg-orange-400" },
  PLASTIC: { label: "塑料", color: "bg-green-400" },
  MOLD_PARTS: { label: "模具标准件", color: "bg-blue-400" },
  CUTTING_TOOLS: { label: "刀具", color: "bg-purple-400" },
  LUBRICANTS: { label: "润滑剂", color: "bg-amber-400" },
  OTHER: { label: "其他", color: "bg-slate-400" },
};

export function formatCurrency(value: number) {
  return `¥${value.toFixed(2)}`;
}

export function formatNumber(value: number) {
  return value.toLocaleString("zh-CN");
}

export function formatDate(date: Date | string) {
  const d = new Date(date);
  return d.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function formatDateTime(date: Date | string) {
  const d = new Date(date);
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysBetween(from: Date | string, to: Date | string) {
  const f = new Date(from);
  const t = new Date(to);
  const diff = t.getTime() - f.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export const MATERIAL_CATEGORIES = [
  "STEEL",
  "ALUMINUM",
  "COPPER",
  "PLASTIC",
  "MOLD_PARTS",
  "CUTTING_TOOLS",
  "LUBRICANTS",
  "OTHER",
];

export const BATCH_STATUSES = ["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK", "EXPIRED", "FROZEN"];

export const RECEIPT_STATUSES = ["DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "COMPLETED", "CANCELLED"];

export const STOCK_CHANGE_TYPES = ["INBOUND", "OUTBOUND", "ADJUSTMENT", "TRANSFER", "RETURN"];

export const ALERT_LEVELS = ["CRITICAL", "WARNING", "INFO"];

export const ALERT_TYPES = ["LOW_STOCK", "OUT_OF_STOCK", "HIGH_CONSUMPTION", "EXPIRING_SOON", "ABNORMAL_LOSS"];
