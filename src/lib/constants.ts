export const USER_ROLES = {
  ADMIN: { label: '管理员', color: 'text-red-600', bgColor: 'bg-red-100' },
  REVIEWER: { label: '审核员', color: 'text-amber-600', bgColor: 'bg-amber-100' },
  PROCESSOR: { label: '处理员', color: 'text-blue-600', bgColor: 'bg-blue-100' }
};

export const VEHICLE_STATUSES = {
  PENDING_INSPECTION: { label: '待检测', color: 'text-gray-600', bgColor: 'bg-gray-100' },
  INSPECTION_COMPLETED: { label: '检测完成', color: 'text-cyan-600', bgColor: 'bg-cyan-100' },
  VALUATION_IN_PROGRESS: { label: '估价中', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  PENDING_REVIEW: { label: '待审核', color: 'text-amber-600', bgColor: 'bg-amber-100' },
  VALUATION_APPROVED: { label: '估价通过', color: 'text-green-600', bgColor: 'bg-green-100' },
  NEGOTIATION_IN_PROGRESS: { label: '议价中', color: 'text-purple-600', bgColor: 'bg-purple-100' },
  NEGOTIATION_COMPLETED: { label: '议价完成', color: 'text-green-600', bgColor: 'bg-green-100' },
  PURCHASED: { label: '已收购', color: 'text-green-600', bgColor: 'bg-green-100' },
  IN_PREPARATION: { label: '整备中', color: 'text-orange-600', bgColor: 'bg-orange-100' },
  PREPARATION_COMPLETED: { label: '整备完成', color: 'text-green-600', bgColor: 'bg-green-100' },
  FOR_SALE: { label: '在售', color: 'text-green-600', bgColor: 'bg-green-100' },
  SOLD: { label: '已售出', color: 'text-gray-600', bgColor: 'bg-gray-200' },
  EXCEPTION: { label: '异常单', color: 'text-red-600', bgColor: 'bg-red-100' },
  REJECTED: { label: '已拒绝', color: 'text-red-600', bgColor: 'bg-red-100' }
};

export const VALUATION_STATUSES = {
  DRAFT: { label: '草稿', color: 'text-gray-600', bgColor: 'bg-gray-100' },
  PENDING_REVIEW: { label: '待审核', color: 'text-amber-600', bgColor: 'bg-amber-100' },
  APPROVED: { label: '已通过', color: 'text-green-600', bgColor: 'bg-green-100' },
  REJECTED: { label: '已拒绝', color: 'text-red-600', bgColor: 'bg-red-100' },
  SUPERSEDED: { label: '已替代', color: 'text-gray-400', bgColor: 'bg-gray-50' }
};

export const REPAIR_STATUSES = {
  PENDING: { label: '待开始', color: 'text-gray-600', bgColor: 'bg-gray-100' },
  IN_PROGRESS: { label: '进行中', color: 'text-amber-600', bgColor: 'bg-amber-100' },
  COMPLETED: { label: '已完成', color: 'text-green-600', bgColor: 'bg-green-100' },
  CANCELLED: { label: '已取消', color: 'text-red-600', bgColor: 'bg-red-100' }
};

export const INSPECTION_RESULTS = {
  NORMAL: { label: '正常', color: 'text-green-600', bgColor: 'bg-green-100' },
  MINOR: { label: '轻微', color: 'text-amber-600', bgColor: 'bg-amber-100' },
  SERIOUS: { label: '严重', color: 'text-orange-600', bgColor: 'bg-orange-100' },
  ABNORMAL: { label: '异常', color: 'text-red-600', bgColor: 'bg-red-100' }
};

export const EXPENSE_TYPES = {
  REPAIR: { label: '维修费用', color: 'text-red-600', bgColor: 'bg-red-50' },
  INSURANCE: { label: '保险', color: 'text-blue-600', bgColor: 'bg-blue-50' },
  TRANSFER: { label: '过户', color: 'text-green-600', bgColor: 'bg-green-50' },
  INSPECTION: { label: '检测', color: 'text-purple-600', bgColor: 'bg-purple-50' },
  OTHER: { label: '其他', color: 'text-gray-600', bgColor: 'bg-gray-50' }
};

export const EXPENSE_STATUSES = {
  PENDING: { label: '待核销', color: 'text-amber-600', bgColor: 'bg-amber-100' },
  APPROVED: { label: '已核销', color: 'text-green-600', bgColor: 'bg-green-100' },
  REJECTED: { label: '已拒绝', color: 'text-red-600', bgColor: 'bg-red-100' }
};

export const AUDIT_ACTIONS = {
  CREATE: { label: '创建', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  UPDATE: { label: '更新', color: 'text-amber-600', bgColor: 'bg-amber-100' },
  DELETE: { label: '删除', color: 'text-red-600', bgColor: 'bg-red-100' },
  APPROVE: { label: '审批通过', color: 'text-green-600', bgColor: 'bg-green-100' },
  REJECT: { label: '审批拒绝', color: 'text-red-600', bgColor: 'bg-red-100' },
  REVIEW: { label: '审核', color: 'text-purple-600', bgColor: 'bg-purple-100' },
  LOGIN: { label: '登录', color: 'text-cyan-600', bgColor: 'bg-cyan-100' },
  LOGOUT: { label: '登出', color: 'text-gray-600', bgColor: 'bg-gray-100' }
};

export const AUDIT_ENTITIES = {
  VEHICLE: { label: '车辆' },
  INSPECTION: { label: '检测记录' },
  VALUATION: { label: '估价' },
  NEGOTIATION: { label: '议价' },
  REPAIR: { label: '维修' },
  EXPENSE: { label: '费用' },
  USER: { label: '用户' }
};

export const INSPECTION_CATEGORIES = {
  EXTERIOR: { label: '外观' },
  INTERIOR: { label: '内饰' },
  ENGINE: { label: '发动机' },
  CHASSIS: { label: '底盘' },
  TIRES: { label: '轮胎' },
  ELECTRICAL: { label: '电器' },
  DOCUMENTS: { label: '手续' }
};

export const DEFAULT_INSPECTION_TEMPLATES = [
  { category: '外观', name: '前保险杠', severity: 'MINOR' },
  { category: '外观', name: '后保险杠', severity: 'MINOR' },
  { category: '外观', name: '左前翼子板', severity: 'SERIOUS' },
  { category: '外观', name: '右前翼子板', severity: 'SERIOUS' },
  { category: '外观', name: '左后翼子板', severity: 'SERIOUS' },
  { category: '外观', name: '右后翼子板', severity: 'SERIOUS' },
  { category: '外观', name: '左前门', severity: 'MINOR' },
  { category: '外观', name: '右前门', severity: 'MINOR' },
  { category: '外观', name: '左后门', severity: 'MINOR' },
  { category: '外观', name: '右后门', severity: 'MINOR' },
  { category: '外观', name: '引擎盖', severity: 'SERIOUS' },
  { category: '外观', name: '后备箱盖', severity: 'MINOR' },
  { category: '外观', name: '前挡风玻璃', severity: 'SERIOUS' },
  { category: '外观', name: '后挡风玻璃', severity: 'MINOR' },
  { category: '外观', name: '前大灯', severity: 'MINOR' },
  { category: '外观', name: '后尾灯', severity: 'MINOR' },
  { category: '外观', name: '车顶', severity: 'MINOR' },
  
  { category: '内饰', name: '仪表台', severity: 'MINOR' },
  { category: '内饰', name: '主驾座椅', severity: 'MINOR' },
  { category: '内饰', name: '副驾座椅', severity: 'MINOR' },
  { category: '内饰', name: '后排座椅', severity: 'MINOR' },
  { category: '内饰', name: '方向盘', severity: 'MINOR' },
  { category: '内饰', name: '仪表盘', severity: 'SERIOUS' },
  { category: '内饰', name: '中控屏幕', severity: 'MINOR' },
  { category: '内饰', name: '空调系统', severity: 'MINOR' },
  { category: '内饰', name: '天窗', severity: 'MINOR' },
  { category: '内饰', name: '车内顶棚', severity: 'MINOR' },
  { category: '内饰', name: '安全带', severity: 'ABNORMAL' },
  
  { category: '发动机', name: '发动机外观', severity: 'ABNORMAL' },
  { category: '发动机', name: '发动机怠速', severity: 'ABNORMAL' },
  { category: '发动机', name: '发动机机油', severity: 'MINOR' },
  { category: '发动机', name: '防冻液', severity: 'MINOR' },
  { category: '发动机', name: '变速箱油', severity: 'MINOR' },
  { category: '发动机', name: '刹车油', severity: 'ABNORMAL' },
  { category: '发动机', name: '火花塞', severity: 'MINOR' },
  { category: '发动机', name: '电瓶', severity: 'MINOR' },
  
  { category: '底盘', name: '前悬挂', severity: 'ABNORMAL' },
  { category: '底盘', name: '后悬挂', severity: 'ABNORMAL' },
  { category: '底盘', name: '减震器', severity: 'ABNORMAL' },
  { category: '底盘', name: '方向机', severity: 'ABNORMAL' },
  { category: '底盘', name: '刹车系统', severity: 'ABNORMAL' },
  { category: '底盘', name: '底盘整体', severity: 'ABNORMAL' },
  
  { category: '轮胎', name: '左前轮胎', severity: 'MINOR' },
  { category: '轮胎', name: '右前轮胎', severity: 'MINOR' },
  { category: '轮胎', name: '左后轮胎', severity: 'MINOR' },
  { category: '轮胎', name: '右后轮胎', severity: 'MINOR' },
  { category: '轮胎', name: '备胎', severity: 'MINOR' },
  
  { category: '电器', name: '灯光系统', severity: 'MINOR' },
  { category: '电器', name: '电动车窗', severity: 'MINOR' },
  { category: '电器', name: '电动后视镜', severity: 'MINOR' },
  { category: '电器', name: '音响系统', severity: 'MINOR' },
  { category: '电器', name: '雨刷系统', severity: 'MINOR' },
  { category: '电器', name: '防盗系统', severity: 'ABNORMAL' },
  
  { category: '手续', name: '行驶证', severity: 'ABNORMAL' },
  { category: '手续', name: '登记证书', severity: 'ABNORMAL' },
  { category: '手续', name: '交强险', severity: 'MINOR' },
  { category: '手续', name: '商业险', severity: 'MINOR' },
  { category: '手续', name: '年审', severity: 'ABNORMAL' },
  { category: '手续', name: '保养记录', severity: 'MINOR' },
  { category: '手续', name: '钥匙', severity: 'MINOR' }
];

export const FUEL_TYPES = {
  GASOLINE: '汽油',
  DIESEL: '柴油',
  HYBRID: '混动',
  ELECTRIC: '纯电',
  PLUGIN_HYBRID: '插混'
};

export const TRANSMISSION_TYPES = {
  MANUAL: '手动',
  AUTOMATIC: '自动',
  CVT: 'CVT',
  DSG: '双离合'
};
