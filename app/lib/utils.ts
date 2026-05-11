import dayjs from "dayjs";
import type { TimeRange } from "./constants";

export function getTimeRange(range: TimeRange): { start: Date; end: Date } {
  const end = new Date();
  const start = dayjs(end);

  switch (range) {
    case "1h":
      return { start: start.subtract(1, "hour").toDate(), end };
    case "6h":
      return { start: start.subtract(6, "hour").toDate(), end };
    case "24h":
      return { start: start.subtract(24, "hour").toDate(), end };
    case "7d":
      return { start: start.subtract(7, "day").toDate(), end };
    case "30d":
      return { start: start.subtract(30, "day").toDate(), end };
    default:
      return { start: start.subtract(24, "hour").toDate(), end };
  }
}

export function formatDateTime(date: Date | string): string {
  return dayjs(date).format("YYYY-MM-DD HH:mm:ss");
}

export function formatDate(date: Date | string): string {
  return dayjs(date).format("YYYY-MM-DD");
}

export function formatRelativeTime(date: Date | string): string {
  const now = dayjs();
  const d = dayjs(date);
  const diffMinutes = now.diff(d, "minute");
  const diffHours = now.diff(d, "hour");
  const diffDays = now.diff(d, "day");

  if (diffMinutes < 1) return "刚刚";
  if (diffMinutes < 60) return `${diffMinutes}分钟前`;
  if (diffHours < 24) return `${diffHours}小时前`;
  if (diffDays < 7) return `${diffDays}天前`;
  return formatDate(date);
}

export function generateTimeSeriesData(start: Date, end: Date): { time: string; timestamp: number }[] {
  const data: { time: string; timestamp: number }[] = [];
  const startTime = dayjs(start);
  const endTime = dayjs(end);
  const diffHours = endTime.diff(startTime, "hour");

  let step = 1;
  let format = "HH:00";

  if (diffHours > 24) {
    step = 24;
    format = "MM-DD";
  }

  let current = startTime.startOf("hour");
  while (current.isBefore(endTime) || current.isSame(endTime)) {
    data.push({
      time: current.format(format),
      timestamp: current.valueOf(),
    });
    current = current.add(step, "hour");
  }

  return data;
}

export function validateKeyword(word: string): { valid: boolean; message?: string } {
  if (!word || word.trim().length === 0) {
    return { valid: false, message: "关键词不能为空" };
  }
  if (word.trim().length < 2) {
    return { valid: false, message: "关键词至少需要2个字符" };
  }
  if (word.trim().length > 20) {
    return { valid: false, message: "关键词不能超过20个字符" };
  }
  return { valid: true };
}
