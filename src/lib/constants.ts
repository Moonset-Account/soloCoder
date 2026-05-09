export const BOOK_STATUS_LABELS: Record<string, string> = {
  pending: "待处理",
  comparing: "比价中",
  price_updated: "已调价",
  sold: "已售出",
  removed: "已下架",
  error: "异常",
};

export const BOOK_STATUS_COLORS: Record<string, string> = {
  pending: "badge-gray",
  comparing: "badge-info",
  price_updated: "badge-success",
  sold: "badge-success",
  removed: "badge-gray",
  error: "badge-danger",
};

export const BOOK_CONDITION_LABELS: Record<string, string> = {
  new: "全新",
  like_new: "九成新",
  good: "良好",
  fair: "一般",
  poor: "较差",
};

export const COMPARISON_STATUS_LABELS: Record<string, string> = {
  higher: "价格偏高",
  lower: "价格偏低",
  equal: "价格持平",
  not_found: "未找到竞品",
  error: "比价失败",
};

export const COMPARISON_STATUS_COLORS: Record<string, string> = {
  higher: "badge-warning",
  lower: "badge-success",
  equal: "badge-info",
  not_found: "badge-gray",
  error: "badge-danger",
};

export const PLATFORMS = [
  { id: "platform-1", name: "孔夫子旧书网", code: "kongfz" },
  { id: "platform-2", name: "转转二手", code: "zhuanzhuan" },
  { id: "platform-3", name: "闲鱼", code: "xianyu" },
  { id: "platform-4", name: "多抓鱼", code: "duozhuayu" },
];
