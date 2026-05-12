export type InvoiceStatus = 'pending' | 'partial' | 'paid' | 'cancelled';
export type ProjectStatus = 'in_progress' | 'review' | 'completed' | 'cancelled';
export type ProjectType = 'talk_show' | 'drama' | 'product_show' | 'tutorial' | 'other';
export type Complexity = 'simple' | 'medium' | 'high';
export type AlertType = 'payment_overdue' | 'amount_mismatch' | 'abnormal_cost' | 'deadline_near';
export type AlertSeverity = 'info' | 'warning' | 'error';
export type PaymentMethod = 'cash' | 'transfer' | 'wechat' | 'alipay' | 'other';
export type CostCategory = 'material' | 'labor' | 'equipment' | 'royalty' | 'other';
export type VersionStatus = 'submitted' | 'feedback_needed' | 'revised' | 'approved';

export const invoiceStatusLabels: Record<InvoiceStatus, string> = {
  pending: '待收款',
  partial: '部分收款',
  paid: '已结清',
  cancelled: '已取消'
};

export const invoiceStatusColors: Record<InvoiceStatus, string> = {
  pending: '#f59e0b',
  partial: '#3b82f6',
  paid: '#10b981',
  cancelled: '#6b7280'
};

export const projectStatusLabels: Record<ProjectStatus, string> = {
  in_progress: '进行中',
  review: '审核中',
  completed: '已完成',
  cancelled: '已取消'
};

export const projectTypeLabels: Record<ProjectType, string> = {
  talk_show: '口播',
  drama: '剧情',
  product_show: '产品展示',
  tutorial: '教程',
  other: '其他'
};

export const complexityLabels: Record<Complexity, string> = {
  simple: '简单',
  medium: '中等',
  high: '复杂'
};

export const alertTypeLabels: Record<AlertType, string> = {
  payment_overdue: '付款逾期',
  amount_mismatch: '金额不符',
  abnormal_cost: '成本异常',
  deadline_near: '临近截止'
};

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: '现金',
  transfer: '银行转账',
  wechat: '微信支付',
  alipay: '支付宝',
  other: '其他'
};

export const costCategoryLabels: Record<CostCategory, string> = {
  material: '物料',
  labor: '人工',
  equipment: '设备',
  royalty: '版权',
  other: '其他'
};

export const versionStatusLabels: Record<VersionStatus, string> = {
  submitted: '已提交',
  feedback_needed: '待修改',
  revised: '已修订',
  approved: '已通过'
};
