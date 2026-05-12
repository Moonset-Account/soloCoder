export type UserRole = 'ADMIN' | 'WAREHOUSE' | 'STAFF';

export type MaterialCategory = 'COFFEE_BEAN' | 'DAIRY' | 'SYRUP' | 'TEA' | 'BAKING' | 'PACKAGING' | 'OTHER';

export type BatchStatus = 'NORMAL' | 'WARNING' | 'EXPIRED' | 'USED_UP';

export type StockChangeType = 'INBOUND' | 'OUTBOUND' | 'ADJUSTMENT' | 'WASTAGE' | 'TRANSFER';

export type WastageReason = 'EXPIRED' | 'DAMAGED' | 'QUALITY_ISSUE' | 'OVER_PRODUCTION' | 'OTHER';

export function asMaterialCategory(value: string): MaterialCategory {
  return value as MaterialCategory;
}

export function asBatchStatus(value: string): BatchStatus {
  return value as BatchStatus;
}

export function asStockChangeType(value: string): StockChangeType {
  return value as StockChangeType;
}

export function asWastageReason(value: string): WastageReason {
  return value as WastageReason;
}

export interface Session {
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

export interface MaterialWithBatches {
  id: string;
  name: string;
  sku: string;
  category: MaterialCategory;
  unit: string;
  minStock: number;
  warningDays: number;
  costPrice: number;
  batches: {
    id: string;
    batchNumber: string;
    currentQuantity: number;
    unitCost: number;
    expiryDate: Date;
    status: BatchStatus;
  }[];
}

export interface DashboardStats {
  totalMaterials: number;
  warningBatches: number;
  expiredBatches: number;
  totalStockValue: number;
  monthlyWastage: number;
  lowStockMaterials: number;
}

export const CategoryLabels: Record<MaterialCategory, string> = {
  COFFEE_BEAN: '咖啡豆',
  DAIRY: '乳制品',
  SYRUP: '糖浆',
  TEA: '茶叶',
  BAKING: '烘焙原料',
  PACKAGING: '包装材料',
  OTHER: '其他'
};

export const StatusLabels: Record<BatchStatus, string> = {
  NORMAL: '正常',
  WARNING: '即将过期',
  EXPIRED: '已过期',
  USED_UP: '已用完'
};

export const ChangeTypeLabels: Record<StockChangeType, string> = {
  INBOUND: '入库',
  OUTBOUND: '出库',
  ADJUSTMENT: '调整',
  WASTAGE: '损耗',
  TRANSFER: '调拨'
};

export const WastageReasonLabels: Record<WastageReason, string> = {
  EXPIRED: '过期',
  DAMAGED: '损坏',
  QUALITY_ISSUE: '质量问题',
  OVER_PRODUCTION: '生产过量',
  OTHER: '其他'
};

export const RoleLabels: Record<UserRole, string> = {
  ADMIN: '管理员',
  WAREHOUSE: '仓储人员',
  STAFF: '普通员工'
};
