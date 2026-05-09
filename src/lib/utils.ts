export function formatDate(dateStr: string | null): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  return date.toLocaleDateString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" });
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    minimumFractionDigits: 2
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("zh-CN").format(value);
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    AVAILABLE: "正常可用",
    LOW_STOCK: "库存不足",
    EXPIRED: "已过期",
    DEPLETED: "已耗尽",
    RESERVED: "已预留"
  };
  return labels[status] || status;
}

export function getStatusBadgeClass(status: string): string {
  const classes: Record<string, string> = {
    AVAILABLE: "badge-available",
    LOW_STOCK: "badge-low-stock",
    EXPIRED: "badge-expired",
    DEPLETED: "badge-depleted",
    RESERVED: "badge-reserved"
  };
  return classes[status] || "badge-depleted";
}

export function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    ADMIN: "系统管理员",
    WAREHOUSE: "仓储管理员",
    EXECUTOR: "执行人员"
  };
  return labels[role] || role;
}

export function canEdit(role: string): boolean {
  return role === "ADMIN" || role === "WAREHOUSE";
}

export function canDelete(role: string): boolean {
  return role === "ADMIN";
}

export function generateId(): string {
  return `id-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function isExpired(expiryDate: string | null): boolean {
  if (!expiryDate) return false;
  return new Date(expiryDate) < new Date();
}

export function isLowStock(quantity: number, minThreshold: number): boolean {
  return quantity <= minThreshold;
}
