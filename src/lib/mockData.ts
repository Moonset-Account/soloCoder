import type { BatchStatus, UserRole } from "@prisma/client";

export type MockReagent = {
  id: string;
  name: string;
  category: string;
  unit: string;
  minThreshold: number;
  maxThreshold: number;
  unitPrice: number;
  supplier: string | null;
  description: string | null;
};

export type MockBatch = {
  id: string;
  reagentId: string;
  batchNumber: string;
  quantity: number;
  status: BatchStatus;
  productionDate: string | null;
  expiryDate: string | null;
  receivedDate: string;
  location: string | null;
  createdBy: string | null;
  reagentName: string;
};

export type MockAlert = {
  id: string;
  type: string;
  reagentId: string | null;
  batchId: string | null;
  message: string;
  level: string;
  isRead: boolean;
  createdAt: string;
  resolvedAt: string | null;
};

export type MockUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export const mockUsers: MockUser[] = [
  { id: "user-1", name: "系统管理员", email: "admin@lab.com", role: "ADMIN" },
  { id: "user-2", name: "仓储管理员", email: "warehouse@lab.com", role: "WAREHOUSE" },
  { id: "user-3", name: "执行人员", email: "executor@lab.com", role: "EXECUTOR" }
];

export const mockReagents: MockReagent[] = [
  { id: "reagent-1", name: "生理盐水", category: "溶液", unit: "瓶", minThreshold: 20, maxThreshold: 100, unitPrice: 15.5, supplier: "国药集团", description: "0.9%氯化钠溶液" },
  { id: "reagent-2", name: "无水乙醇", category: "试剂", unit: "瓶", minThreshold: 15, maxThreshold: 80, unitPrice: 25.0, supplier: "阿拉丁", description: "分析纯级别" },
  { id: "reagent-3", name: "琼脂糖", category: "凝胶", unit: "g", minThreshold: 50, maxThreshold: 500, unitPrice: 0.5, supplier: "Thermo", description: "用于核酸电泳" },
  { id: "reagent-4", name: "Taq酶", category: "酶制剂", unit: "U", minThreshold: 1000, maxThreshold: 10000, unitPrice: 0.02, supplier: "NEB", description: "高保真DNA聚合酶" },
  { id: "reagent-5", name: "PCR引物", category: "引物", unit: "条", minThreshold: 5, maxThreshold: 50, unitPrice: 50.0, supplier: "擎科生物", description: "定制合成引物" },
  { id: "reagent-6", name: "离心管", category: "耗材", unit: "盒", minThreshold: 10, maxThreshold: 100, unitPrice: 35.0, supplier: "Axygen", description: "1.5mL 灭菌离心管" },
  { id: "reagent-7", name: "移液器枪头", category: "耗材", unit: "盒", minThreshold: 20, maxThreshold: 200, unitPrice: 18.0, supplier: "Eppendorf", description: "10-1000uL 通用枪头" },
  { id: "reagent-8", name: "染色液", category: "染色剂", unit: "mL", minThreshold: 100, maxThreshold: 1000, unitPrice: 0.8, supplier: "Bio-Rad", description: "核酸凝胶染色液" }
];

export const mockBatches: MockBatch[] = [
  { id: "batch-1", reagentId: "reagent-1", batchNumber: "B2024001", quantity: 85, status: "AVAILABLE", productionDate: "2024-01-15", expiryDate: "2026-01-15", receivedDate: "2024-02-01", location: "A-1-01", createdBy: "user-2", reagentName: "生理盐水" },
  { id: "batch-2", reagentId: "reagent-1", batchNumber: "B2024002", quantity: 5, status: "LOW_STOCK", productionDate: "2024-02-01", expiryDate: "2026-02-01", receivedDate: "2024-03-01", location: "A-1-02", createdBy: "user-2", reagentName: "生理盐水" },
  { id: "batch-3", reagentId: "reagent-2", batchNumber: "E2024050", quantity: 2, status: "EXPIRED", productionDate: "2023-01-01", expiryDate: "2024-01-01", receivedDate: "2023-02-01", location: "A-2-01", createdBy: "user-2", reagentName: "无水乙醇" },
  { id: "batch-4", reagentId: "reagent-3", batchNumber: "A2024010", quantity: 450, status: "AVAILABLE", productionDate: "2024-01-20", expiryDate: "2027-01-20", receivedDate: "2024-02-10", location: "B-1-01", createdBy: "user-2", reagentName: "琼脂糖" },
  { id: "batch-5", reagentId: "reagent-4", batchNumber: "T2024003", quantity: 8500, status: "AVAILABLE", productionDate: "2024-02-10", expiryDate: "2026-02-10", receivedDate: "2024-03-01", location: "C-1-01", createdBy: "user-2", reagentName: "Taq酶" },
  { id: "batch-6", reagentId: "reagent-5", batchNumber: "P2024007", quantity: 3, status: "LOW_STOCK", productionDate: "2024-01-05", expiryDate: "2025-01-05", receivedDate: "2024-01-15", location: "C-2-01", createdBy: "user-2", reagentName: "PCR引物" },
  { id: "batch-7", reagentId: "reagent-6", batchNumber: "C2024015", quantity: 45, status: "AVAILABLE", productionDate: "2024-02-15", expiryDate: "2029-02-15", receivedDate: "2024-03-05", location: "D-1-01", createdBy: "user-2", reagentName: "离心管" },
  { id: "batch-8", reagentId: "reagent-7", batchNumber: "T2024020", quantity: 180, status: "AVAILABLE", productionDate: "2024-02-20", expiryDate: "2029-02-20", receivedDate: "2024-03-10", location: "D-1-02", createdBy: "user-2", reagentName: "移液器枪头" },
  { id: "batch-9", reagentId: "reagent-7", batchNumber: "T2024021", quantity: 5, status: "DEPLETED", productionDate: "2023-06-01", expiryDate: "2024-04-01", receivedDate: "2023-07-01", location: "D-1-03", createdBy: "user-2", reagentName: "移液器枪头" },
  { id: "batch-10", reagentId: "reagent-8", batchNumber: "S2024008", quantity: 0, status: "DEPLETED", productionDate: "2023-05-10", expiryDate: "2025-05-10", receivedDate: "2023-06-10", location: "E-1-01", createdBy: "user-2", reagentName: "染色液" }
];

export const mockAlerts: MockAlert[] = [
  { id: "alert-1", type: "LOW_STOCK", reagentId: "reagent-1", batchId: null, message: "生理盐水库存不足，当前库存仅5瓶，请及时补货", level: "WARNING", isRead: false, createdAt: "2024-05-08T10:30:00Z", resolvedAt: null },
  { id: "alert-2", type: "EXPIRED", reagentId: "reagent-2", batchId: "batch-3", message: "无水乙醇批次E2024050已过期，请立即处理", level: "CRITICAL", isRead: false, createdAt: "2024-05-08T09:00:00Z", resolvedAt: null },
  { id: "alert-3", type: "LOW_STOCK", reagentId: "reagent-5", batchId: null, message: "PCR引物库存低于阈值，当前仅3条", level: "WARNING", isRead: true, createdAt: "2024-05-07T14:20:00Z", resolvedAt: null },
  { id: "alert-4", type: "DEPLETED", reagentId: "reagent-7", batchId: "batch-9", message: "移液器枪头批次T2024021已耗尽", level: "INFO", isRead: true, createdAt: "2024-05-06T16:00:00Z", resolvedAt: "2024-05-07T10:00:00Z" },
  { id: "alert-5", type: "DEPLETED", reagentId: "reagent-8", batchId: "batch-10", message: "染色液已完全消耗，需要重新采购", level: "INFO", isRead: false, createdAt: "2024-05-05T11:00:00Z", resolvedAt: null }
];

export const costStats = {
  totalInventory: 12580.50,
  monthlyUsage: 3250.80,
  annualForecast: 39009.60,
  costByCategory: [
    { category: "溶液", value: 2500, count: 2 },
    { category: "试剂", value: 1800, count: 1 },
    { category: "凝胶", value: 800, count: 1 },
    { category: "酶制剂", value: 4200, count: 1 },
    { category: "引物", value: 1250, count: 1 },
    { category: "耗材", value: 1580.50, count: 2 },
    { category: "染色剂", value: 450, count: 1 }
  ],
  usageTrend: [
    { month: "1月", usage: 2800, forecast: 3000 },
    { month: "2月", usage: 2650, forecast: 2900 },
    { month: "3月", usage: 3100, forecast: 3100 },
    { month: "4月", usage: 3250, forecast: 3200 },
    { month: "5月", usage: 3050, forecast: 3300 }
  ],
  replenishmentSuggestions: [
    { id: "suggestion-1", reagentName: "生理盐水", currentStock: 5, minThreshold: 20, suggestedQuantity: 80, reason: "库存远低于安全阈值，建议补货至上限", priority: "high" },
    { id: "suggestion-2", reagentName: "PCR引物", currentStock: 3, minThreshold: 5, suggestedQuantity: 42, reason: "接近警戒线，建议立即补货", priority: "high" },
    { id: "suggestion-3", reagentName: "无水乙醇", currentStock: 2, minThreshold: 15, suggestedQuantity: 78, reason: "存在过期批次，需清理后重新采购", priority: "medium" },
    { id: "suggestion-4", reagentName: "染色液", currentStock: 0, minThreshold: 100, suggestedQuantity: 950, reason: "已完全耗尽，需紧急补货", priority: "high" }
  ],
  alternativeSuggestions: [
    { id: "alt-1", original: "Taq酶 (NEB)", alternative: "Taq酶 (Thermo)", priceDiff: "低15%", availability: "有现货", reason: "性能接近，成本更低" },
    { id: "alt-2", original: "离心管 (Axygen)", alternative: "离心管 (国产)", priceDiff: "低40%", availability: "有现货", reason: "品质可靠，性价比高" }
  ]
};

export const stockSummary = {
  totalBatches: 10,
  availableBatches: 5,
  lowStockBatches: 2,
  expiredBatches: 1,
  depletedBatches: 2,
  totalReagents: 8,
  categories: ["溶液", "试剂", "凝胶", "酶制剂", "引物", "耗材", "染色剂"]
};
