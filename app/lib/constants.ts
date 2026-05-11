export const ALERT_LEVEL_CONFIG: Record<string, { label: string; color: string; bgColor: string; borderColor: string }> = {
  LOW: { label: "低危", color: "text-blue-600", bgColor: "bg-blue-50", borderColor: "border-blue-200" },
  MEDIUM: { label: "中危", color: "text-yellow-600", bgColor: "bg-yellow-50", borderColor: "border-yellow-200" },
  HIGH: { label: "高危", color: "text-orange-600", bgColor: "bg-orange-50", borderColor: "border-orange-200" },
  CRITICAL: { label: "紧急", color: "text-red-600", bgColor: "bg-red-50", borderColor: "border-red-200" },
};

export const DISPOSAL_STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  OPEN: { label: "待处理", color: "text-red-600", bgColor: "bg-red-100" },
  IN_PROGRESS: { label: "处理中", color: "text-blue-600", bgColor: "bg-blue-100" },
  RESOLVED: { label: "已解决", color: "text-green-600", bgColor: "bg-green-100" },
  CLOSED: { label: "已关闭", color: "text-gray-600", bgColor: "bg-gray-100" },
};

export const REVIEW_STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  PENDING: { label: "待复核", color: "text-yellow-600", bgColor: "bg-yellow-100" },
  APPROVED: { label: "已通过", color: "text-green-600", bgColor: "bg-green-100" },
  REJECTED: { label: "已驳回", color: "text-red-600", bgColor: "bg-red-100" },
  ESCALATED: { label: "已升级", color: "text-orange-600", bgColor: "bg-orange-100" },
};

export const PLATFORM_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  WEIBO: { label: "微博", color: "text-red-500", icon: "WB" },
  WECHAT: { label: "微信公众号", color: "text-green-500", icon: "WX" },
  DOUYIN: { label: "抖音", color: "text-black", icon: "DY" },
  XIAOHONGSHU: { label: "小红书", color: "text-pink-500", icon: "XHS" },
  BILIBILI: { label: "B站", color: "text-pink-600", icon: "B" },
  ZHIHU: { label: "知乎", color: "text-blue-500", icon: "ZH" },
};

export const TIME_RANGES = [
  { key: "1h", label: "近1小时" },
  { key: "6h", label: "近6小时" },
  { key: "24h", label: "近24小时" },
  { key: "7d", label: "近7天" },
  { key: "30d", label: "近30天" },
] as const;

export type TimeRange = (typeof TIME_RANGES)[number]["key"];

export const KEYWORD_CATEGORIES = [
  "辱骂攻击",
  "欺诈指控",
  "商品投诉",
  "售后服务",
  "负面评价",
  "内容质疑",
  "违规举报",
  "版权问题",
  "情绪表达",
  "服务投诉",
];

export type AlertLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED" | "ESCALATED";
export type DisposalStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
export type Platform = "WEIBO" | "WECHAT" | "DOUYIN" | "XIAOHONGSHU" | "BILIBILI" | "ZHIHU";
