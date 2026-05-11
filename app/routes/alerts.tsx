import { useState, useEffect, useCallback } from "react";
import { useLoaderData, useSubmit, Link, Form, redirect, useActionData, useNavigation, useRevalidator } from "react-router";
import type { Route } from "./+types/alerts";
import { prisma } from "~/lib/db.server";
import { ALERT_LEVEL_CONFIG, DISPOSAL_STATUS_CONFIG, PLATFORM_CONFIG, TIME_RANGES, type TimeRange } from "~/lib/constants";
import { getTimeRange, formatRelativeTime, formatDateTime } from "~/lib/utils";
import { Card, StatCard, EmptyState, Loading, Toast, Badge, Button } from "~/components/Loading";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import type { AlertLevel, DisposalStatus, Alert, Account, Post, Comment, AlertUpdate } from "@prisma/client";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const timeRange = (url.searchParams.get("timeRange") as TimeRange) || "24h";
  const level = url.searchParams.get("level") as AlertLevel | null;
  const status = url.searchParams.get("status") as DisposalStatus | null;
  const accountId = url.searchParams.get("accountId");
  const search = url.searchParams.get("search") || "";

  const { start, end } = getTimeRange(timeRange);

  const whereClause: any = {
    createdAt: { gte: start, lte: end },
  };

  if (level) whereClause.level = level;
  if (status) whereClause.status = status;
  if (accountId) whereClause.accountId = accountId;
  if (search) {
    whereClause.OR = [
      { title: { contains: search } },
      { description: { contains: search } },
    ];
  }

  const [alerts, accounts, stats, levelDistribution, statusDistribution, timeSeriesData] = await Promise.all([
    prisma.alert.findMany({
      where: whereClause,
      include: {
        account: true,
        post: true,
        comment: true,
        updates: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.account.findMany({ orderBy: { name: "asc" } }),
    prisma.alert.aggregate({
      where: { createdAt: { gte: start, lte: end } },
      _count: true,
    }),
    prisma.alert.groupBy({
      by: ["level"],
      where: { createdAt: { gte: start, lte: end } },
      _count: true,
    }),
    prisma.alert.groupBy({
      by: ["status"],
      where: { createdAt: { gte: start, lte: end } },
      _count: true,
    }),
    prisma.alert.findMany({
      where: { createdAt: { gte: start, lte: end } },
      select: { createdAt: true, level: true },
    }),
  ]);

  const criticalCount = levelDistribution.find((d) => d.level === "CRITICAL")?._count || 0;
  const highCount = levelDistribution.find((d) => d.level === "HIGH")?._count || 0;
  const openCount = statusDistribution.find((d) => d.status === "OPEN")?._count || 0;
  const inProgressCount = statusDistribution.find((d) => d.status === "IN_PROGRESS")?._count || 0;

  const hourlyData = generateHourlyData(timeSeriesData, timeRange);

  return {
    alerts,
    accounts,
    stats: {
      total: stats._count,
      critical: criticalCount,
      high: highCount,
      open: openCount,
      inProgress: inProgressCount,
    },
    levelDistribution: levelDistribution.map((d) => ({
      name: ALERT_LEVEL_CONFIG[d.level].label,
      value: d._count,
      level: d.level,
    })),
    statusDistribution: statusDistribution.map((d) => ({
      name: DISPOSAL_STATUS_CONFIG[d.status].label,
      value: d._count,
      status: d.status,
    })),
    timeSeriesData: hourlyData,
    filters: { timeRange, level, status, accountId, search },
  };
}

function generateHourlyData(alerts: { createdAt: Date; level: AlertLevel }[], range: TimeRange) {
  const buckets: Record<string, { time: string; total: number; critical: number; high: number; medium: number }> = {};
  const now = new Date();
  const { start } = getTimeRange(range);

  let current = new Date(start);
  const step = range === "7d" || range === "30d" ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000;
  const format = range === "7d" || range === "30d" ? "MM-DD" : "HH:00";

  while (current <= now) {
    const key = current.toISOString().slice(0, range === "7d" || range === "30d" ? 10 : 13);
    const timeStr = range === "7d" || range === "30d"
      ? `${current.getMonth() + 1}-${current.getDate().toString().padStart(2, "0")}`
      : `${current.getHours().toString().padStart(2, "0")}:00`;
    buckets[key] = { time: timeStr, total: 0, critical: 0, high: 0, medium: 0 };
    current = new Date(current.getTime() + step);
  }

  for (const alert of alerts) {
    const key = alert.createdAt.toISOString().slice(0, range === "7d" || range === "30d" ? 10 : 13);
    if (buckets[key]) {
      buckets[key].total++;
      if (alert.level === "CRITICAL") buckets[key].critical++;
      else if (alert.level === "HIGH") buckets[key].high++;
      else if (alert.level === "MEDIUM") buckets[key].medium++;
    }
  }

  return Object.values(buckets);
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");
  const alertId = formData.get("alertId") as string;

  if (intent === "update-status") {
    const status = formData.get("status") as DisposalStatus;
    const assignee = formData.get("assignee") as string;
    const resolution = formData.get("resolution") as string;
    const note = formData.get("note") as string;

    const update: any = { status };
    if (assignee) update.assignee = assignee;
    if (resolution) update.resolution = resolution;
    if (status === "RESOLVED" || status === "CLOSED") {
      update.resolvedAt = new Date();
    }

    await prisma.alert.update({
      where: { id: alertId },
      data: {
        ...update,
        updates: {
          create: {
            content: note || `状态更新为: ${DISPOSAL_STATUS_CONFIG[status].label}`,
            operator: "当前用户",
          },
        },
      },
    });

    return { success: true, message: "告警状态已更新" };
  }

  return { success: false, message: "未知操作" };
}

const LEVEL_COLORS: Record<string, string> = {
  紧急: "#ef4444",
  高危: "#f97316",
  中危: "#eab308",
  低危: "#3b82f6",
};

const STATUS_COLORS: Record<string, string> = {
  待处理: "#ef4444",
  处理中: "#3b82f6",
  已解决: "#22c55e",
  已关闭: "#6b7280",
};

export default function AlertsPage() {
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const submit = useSubmit();
  const revalidator = useRevalidator();
  const [selectedAlert, setSelectedAlert] = useState<(Alert & { account: Account; post: Post | null; comment: Comment | null; updates: AlertUpdate[] }) | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const [highlightedLevel, setHighlightedLevel] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    status: "" as DisposalStatus | "",
    assignee: "",
    note: "",
    resolution: "",
  });

  useEffect(() => {
    if (actionData) {
      setToast({ message: actionData.message, type: actionData.success ? "success" : "error" });
      setTimeout(() => setToast(null), 3000);
    }
  }, [actionData]);

  const handleStatusUpdate = useCallback(() => {
    if (!selectedAlert || !formData.status) return;

    const form = new FormData();
    form.set("intent", "update-status");
    form.set("alertId", selectedAlert.id);
    form.set("status", formData.status);
    if (formData.assignee) form.set("assignee", formData.assignee);
    if (formData.note) form.set("note", formData.note);
    if (formData.resolution) form.set("resolution", formData.resolution);

    submit(form, { method: "post" });
    setFormData({ status: "", assignee: "", note: "", resolution: "" });
    setSelectedAlert(null);
  }, [selectedAlert, formData, submit]);

  const handleChartClick = useCallback((data: any) => {
    if (data && data.activePayload && data.activePayload[0]) {
      const levelName = data.activePayload[0].payload.name || data.activePayload[0].payload.level;
      setHighlightedLevel(levelName);
      revalidator.revalidate();
    }
  }, [revalidator]);

  const filteredAlerts = highlightedLevel
    ? data.alerts.filter((a) => ALERT_LEVEL_CONFIG[a.level].label === highlightedLevel)
    : data.alerts;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">告警处置中心</h1>
        <p className="mt-1 text-sm text-gray-500">监控评论区负面舆情，处理告警事件</p>
      </div>

      <Filters
        filters={data.filters}
        accounts={data.accounts}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="告警总数"
          value={data.stats.total}
          change="较昨日 +12%"
          trend="up"
          icon={
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          }
        />
        <StatCard
          label="紧急告警"
          value={data.stats.critical}
          change="需立即处理"
          trend="neutral"
          icon={
            <div className="w-5 h-5 flex items-center justify-center">
              <span className="text-red-600 font-bold text-sm">!</span>
            </div>
          }
        />
        <StatCard
          label="高危告警"
          value={data.stats.high}
          change="较昨日 +5"
          trend="up"
          icon={
            <div className="w-5 h-5 flex items-center justify-center">
              <span className="text-orange-600 font-bold text-sm">!!</span>
            </div>
          }
        />
        <StatCard
          label="待处理"
          value={data.stats.open + data.stats.inProgress}
          change="需要关注"
          trend="neutral"
          icon={
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-900">告警时间线</h3>
            {highlightedLevel && (
              <button
                onClick={() => setHighlightedLevel(null)}
                className="text-xs text-blue-600 hover:text-blue-700"
              >
                清除筛选
              </button>
            )}
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.timeSeriesData} onClick={handleChartClick}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <Tooltip
                  contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb", fontSize: "12px" }}
                />
                <Line type="monotone" dataKey="critical" stroke="#ef4444" strokeWidth={2} name="紧急" dot={false} />
                <Line type="monotone" dataKey="high" stroke="#f97316" strokeWidth={2} name="高危" dot={false} />
                <Line type="monotone" dataKey="medium" stroke="#eab308" strokeWidth={2} name="中危" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-medium text-gray-900 mb-4">风险分布</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart onClick={handleChartClick}>
                <Pie
                  data={data.levelDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={60}
                  innerRadius={30}
                  paddingAngle={2}
                >
                  {data.levelDistribution.map((entry) => (
                    <Cell key={entry.level} fill={LEVEL_COLORS[entry.name] || "#9ca3af"} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2">
            {data.levelDistribution.map((entry) => (
              <div key={entry.level} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: LEVEL_COLORS[entry.name] }} />
                  <span className="text-gray-700">{entry.name}</span>
                </div>
                <span className="font-medium text-gray-900">{entry.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className={`lg:col-span-2 ${selectedAlert ? "hidden lg:block" : ""}`}>
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-gray-900">告警列表</h3>
              <span className="text-sm text-gray-500">{filteredAlerts.length} 条</span>
            </div>
          </div>
          <div className="divide-y divide-gray-100 max-h-96 lg:max-h-[600px] overflow-y-auto">
            {navigation.state === "loading" ? (
              <div className="p-8"><Loading text="加载告警..." /></div>
            ) : filteredAlerts.length === 0 ? (
              <EmptyState
                title="暂无告警"
                description="当前筛选条件下没有告警记录"
              />
            ) : (
              filteredAlerts.map((alert) => (
                <div
                  key={alert.id}
                  onClick={() => setSelectedAlert(alert)}
                  className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${selectedAlert?.id === alert.id ? "bg-blue-50" : ""}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-2 h-2 mt-2 rounded-full ${
                      alert.level === "CRITICAL" ? "bg-red-500" :
                      alert.level === "HIGH" ? "bg-orange-500" :
                      alert.level === "MEDIUM" ? "bg-yellow-500" : "bg-blue-500"
                    }`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-medium text-gray-900 truncate">{alert.title}</h4>
                        <Badge variant={
                          alert.level === "CRITICAL" ? "danger" :
                          alert.level === "HIGH" ? "warning" :
                          alert.level === "MEDIUM" ? "warning" : "info"
                        }>
                          {ALERT_LEVEL_CONFIG[alert.level].label}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-gray-500 truncate">{alert.description}</p>
                      <div className="mt-2 flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <span className={PLATFORM_CONFIG[alert.account.platform].color}>
                            {PLATFORM_CONFIG[alert.account.platform].icon}
                          </span>
                          {alert.account.name}
                        </span>
                        <span>{formatRelativeTime(alert.createdAt)}</span>
                        <span className={`px-2 py-0.5 rounded-full ${DISPOSAL_STATUS_CONFIG[alert.status].bgColor} ${DISPOSAL_STATUS_CONFIG[alert.status].color}`}>
                          {DISPOSAL_STATUS_CONFIG[alert.status].label}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {selectedAlert && (
          <Card className="lg:col-span-1">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-gray-900">告警详情</h3>
                <button
                  onClick={() => setSelectedAlert(null)}
                  className="text-gray-400 hover:text-gray-600 lg:hidden"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
              <div>
                <h4 className="text-base font-semibold text-gray-900">{selectedAlert.title}</h4>
                <div className="mt-2 flex items-center gap-2">
                  <Badge variant={
                    selectedAlert.level === "CRITICAL" ? "danger" :
                    selectedAlert.level === "HIGH" ? "warning" :
                    selectedAlert.level === "MEDIUM" ? "warning" : "info"
                  }>
                    {ALERT_LEVEL_CONFIG[selectedAlert.level].label}
                  </Badge>
                  <span className={`px-2 py-0.5 rounded-full text-xs ${DISPOSAL_STATUS_CONFIG[selectedAlert.status].bgColor} ${DISPOSAL_STATUS_CONFIG[selectedAlert.status].color}`}>
                    {DISPOSAL_STATUS_CONFIG[selectedAlert.status].label}
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-500">关联账号</span>
                  <p className="mt-1 text-gray-900">{selectedAlert.account.name}</p>
                </div>
                {selectedAlert.post && (
                  <div>
                    <span className="text-gray-500">关联帖子</span>
                    <p className="mt-1 text-gray-900 truncate">{selectedAlert.post.title}</p>
                  </div>
                )}
                {selectedAlert.comment && (
                  <div>
                    <span className="text-gray-500">关联评论</span>
                    <p className="mt-1 text-gray-900 bg-gray-50 p-2 rounded">{selectedAlert.comment.content}</p>
                  </div>
                )}
                {selectedAlert.assignee && (
                  <div>
                    <span className="text-gray-500">负责人</span>
                    <p className="mt-1 text-gray-900">{selectedAlert.assignee}</p>
                  </div>
                )}
                {selectedAlert.resolution && (
                  <div>
                    <span className="text-gray-500">处理结果</span>
                    <p className="mt-1 text-gray-900">{selectedAlert.resolution}</p>
                  </div>
                )}
                <div>
                  <span className="text-gray-500">创建时间</span>
                  <p className="mt-1 text-gray-900">{formatDateTime(selectedAlert.createdAt)}</p>
                </div>
              </div>

              {selectedAlert.updates.length > 0 && (
                <div>
                  <span className="text-sm text-gray-500">处理记录</span>
                  <div className="mt-2 space-y-2">
                    {selectedAlert.updates.map((update) => (
                      <div key={update.id} className="bg-gray-50 p-2 rounded text-sm">
                        <p className="text-gray-900">{update.content}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {update.operator} · {formatRelativeTime(update.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Form method="post" className="space-y-3 pt-4 border-t border-gray-200" onSubmit={(e) => {
                e.preventDefault();
                handleStatusUpdate();
              }}>
                <input type="hidden" name="intent" value="update-status" />
                <input type="hidden" name="alertId" value={selectedAlert.id} />

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">更新状态</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as DisposalStatus })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">选择状态</option>
                    <option value="OPEN">待处理</option>
                    <option value="IN_PROGRESS">处理中</option>
                    <option value="RESOLVED">已解决</option>
                    <option value="CLOSED">已关闭</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">负责人</label>
                  <input
                    type="text"
                    name="assignee"
                    value={formData.assignee}
                    onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                    placeholder="输入负责人姓名"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">处理备注</label>
                  <textarea
                    name="note"
                    value={formData.note}
                    onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                    placeholder="输入处理备注..."
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                  />
                </div>

                {(formData.status === "RESOLVED" || formData.status === "CLOSED") && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">处理结果</label>
                    <textarea
                      name="resolution"
                      value={formData.resolution}
                      onChange={(e) => setFormData({ ...formData, resolution: e.target.value })}
                      placeholder="请描述处理结果..."
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                    />
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={!formData.status}
                  className="w-full"
                >
                  确认更新
                </Button>
              </Form>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

function Filters({
  filters,
  accounts,
}: {
  filters: { timeRange: TimeRange; level: AlertLevel | null; status: DisposalStatus | null; accountId: string | null; search: string };
  accounts: { id: string; name: string }[];
}) {
  return (
    <Card className="mb-6 p-4">
      <Form method="get" className="flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-gray-700 mb-1">时间范围</label>
          <div className="flex gap-1">
            {TIME_RANGES.map((range) => (
              <button
                key={range.key}
                type="submit"
                name="timeRange"
                value={range.key}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  filters.timeRange === range.key
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full sm:w-auto">
          <label className="block text-sm font-medium text-gray-700 mb-1">风险等级</label>
          <select
            name="level"
            defaultValue={filters.level || ""}
            onChange={(e) => e.target.form?.requestSubmit()}
            className="w-full sm:w-40 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">全部等级</option>
            <option value="CRITICAL">紧急</option>
            <option value="HIGH">高危</option>
            <option value="MEDIUM">中危</option>
            <option value="LOW">低危</option>
          </select>
        </div>

        <div className="w-full sm:w-auto">
          <label className="block text-sm font-medium text-gray-700 mb-1">处理状态</label>
          <select
            name="status"
            defaultValue={filters.status || ""}
            onChange={(e) => e.target.form?.requestSubmit()}
            className="w-full sm:w-40 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">全部状态</option>
            <option value="OPEN">待处理</option>
            <option value="IN_PROGRESS">处理中</option>
            <option value="RESOLVED">已解决</option>
            <option value="CLOSED">已关闭</option>
          </select>
        </div>

        <div className="w-full sm:w-auto">
          <label className="block text-sm font-medium text-gray-700 mb-1">关联账号</label>
          <select
            name="accountId"
            defaultValue={filters.accountId || ""}
            onChange={(e) => e.target.form?.requestSubmit()}
            className="w-full sm:w-48 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">全部账号</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>{acc.name}</option>
            ))}
          </select>
        </div>

        <div className="w-full sm:flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">搜索</label>
          <div className="relative">
            <input
              type="text"
              name="search"
              defaultValue={filters.search}
              placeholder="搜索告警标题或描述..."
              className="w-full px-3 py-2 pl-9 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>
      </Form>
    </Card>
  );
}
