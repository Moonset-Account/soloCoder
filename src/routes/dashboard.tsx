import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  getDashboardStats,
  getActivityLogs,
  getBooks,
} from "~/lib/server-functions";
import {
  BOOK_STATUS_LABELS,
  BOOK_STATUS_COLORS,
  COMPARISON_STATUS_LABELS,
  COMPARISON_STATUS_COLORS,
} from "~/lib/constants";
import {
  formatCurrency,
  formatDateTime,
  formatPercentage,
  cn,
} from "~/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
  loader: async () => {
    const [stats, logs, books] = await Promise.all([
      getDashboardStats(),
      getActivityLogs(50),
      getBooks(),
    ]);
    return { stats, logs, books };
  },
});

function Dashboard() {
  const { stats, logs, books } = Route.useLoaderData();
  const [viewMode, setViewMode] = useState<"overview" | "history" | "platforms">(
    "overview"
  );

  const statusChartData = useMemo(() => {
    return Object.entries(BOOK_STATUS_LABELS).map(([key, label]) => ({
      name: label,
      value: stats.statusCounts[key] || 0,
    }));
  }, [stats]);

  const historyChartData = useMemo(() => {
    return stats.recentHistory.map((item) => ({
      date: item.date,
      调价次数: item.count,
    }));
  }, [stats]);

  const platformChartData = useMemo(() => {
    return stats.platformStats.map((item) => ({
      name: item.platformName || "未知",
      价格偏低: item.lower,
      价格偏高: item.higher,
      价格持平: item.equal,
    }));
  }, [stats]);

  const COLORS = [
    "#16a34a",
    "#0891b2",
    "#ca8a04",
    "#2563eb",
    "#7c3aed",
    "#dc2626",
  ];

  const totalPurchase = books.reduce(
    (sum, b) => sum + b.purchasePrice,
    0
  );
  const avgProfitMargin = books.length > 0
    ? books.reduce((sum, b) => sum + (b.targetProfitMargin || 0.3), 0) / books.length
    : 0;

  const actionLabels: Record<string, string> = {
    create: "创建",
    update_price: "调价",
    sold: "售出",
    batch_compare: "批量比价",
    delete: "删除",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">统计看板</h1>
          <p className="text-gray-500 mt-1">
            数据概览、价格趋势、历史记录追踪
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode("overview")}
            className={cn(
              "btn",
              viewMode === "overview" ? "btn-primary" : "btn-secondary"
            )}
          >
            数据概览
          </button>
          <button
            onClick={() => setViewMode("history")}
            className={cn(
              "btn",
              viewMode === "history" ? "btn-primary" : "btn-secondary"
            )}
          >
            历史记录
          </button>
          <button
            onClick={() => setViewMode("platforms")}
            className={cn(
              "btn",
              viewMode === "platforms" ? "btn-primary" : "btn-secondary"
            )}
          >
            平台分析
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon="📚"
          label="图书总数"
          value={stats.totalBooks.toString()}
          subValue={`${stats.soldBooks} 已售出`}
          color="bg-blue-50 text-blue-700"
        />
        <StatCard
          icon="💸"
          label="采购总额"
          value={formatCurrency(totalPurchase)}
          subValue={`平均利润率 ${formatPercentage(avgProfitMargin)}`}
          color="bg-primary-50 text-primary-700"
        />
        <StatCard
          icon="🔍"
          label="今日比价"
          value={stats.todayComparisons.toString()}
          subValue="次比价操作"
          color="bg-purple-50 text-purple-700"
        />
        <StatCard
          icon="⚠️"
          label="待处理异常"
          value={stats.errorBooks.toString()}
          subValue="需要人工处理"
          color={
            stats.errorBooks > 0
              ? "bg-danger-50 text-danger-700"
              : "bg-gray-50 text-gray-700"
          }
        />
      </div>

      {viewMode === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              图书状态分布
            </h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {statusChartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4">
              {statusChartData.map((item, index) => (
                <div
                  key={item.name}
                  className="flex items-center gap-2 text-sm"
                >
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="text-gray-600">
                    {item.name}: {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              最近7天调价趋势
            </h3>
            <div className="h-80">
              {historyChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 12 }}
                      stroke="#9ca3af"
                    />
                    <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="调价次数"
                      stroke="#16a34a"
                      strokeWidth={2}
                      dot={{ fill: "#16a34a" }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500">
                  暂无调价数据
                </div>
              )}
            </div>
          </div>

          <div className="card p-6 lg:col-span-2">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              最近活动日志
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-3 font-medium text-gray-500">
                      时间
                    </th>
                    <th className="text-left py-2 px-3 font-medium text-gray-500">
                      操作人
                    </th>
                    <th className="text-left py-2 px-3 font-medium text-gray-500">
                      操作
                    </th>
                    <th className="text-left py-2 px-3 font-medium text-gray-500">
                      详情
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {logs.slice(0, 10).map((log) => (
                    <tr
                      key={log.id}
                      className="border-b border-gray-50 hover:bg-gray-50"
                    >
                      <td className="py-2 px-3 text-gray-500">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="py-2 px-3">
                        <span className="font-medium text-gray-900">
                          {log.user?.name}
                        </span>
                      </td>
                      <td className="py-2 px-3">
                        <span className="badge-info">
                          {actionLabels[log.action] || log.action}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-gray-600 max-w-xs truncate">
                        {log.details ? (
                          <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                            {typeof log.details === "string"
                              ? log.details
                              : JSON.stringify(log.details)}
                          </code>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {viewMode === "history" && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            活动历史记录
          </h3>
          <div className="space-y-4">
            {logs.length > 0 ? (
              logs.map((log) => (
                <TimelineItem
                  key={log.id}
                  time={formatDateTime(log.createdAt)}
                  user={log.user?.name || "未知"}
                  action={actionLabels[log.action] || log.action}
                  details={
                    log.details
                      ? typeof log.details === "string"
                        ? log.details
                        : JSON.stringify(log.details, null, 2)
                      : "-"
                  }
                  actionType={log.action}
                />
              ))
            ) : (
              <div className="text-center py-12 text-gray-500">
                暂无活动记录
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === "platforms" && (
        <div className="space-y-6">
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              各平台比价结果分布
            </h3>
            <div className="h-96">
              {platformChartData.some((d) => d["价格偏低"] || d["价格偏高"] || d["价格持平"]) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={platformChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12 }}
                      stroke="#9ca3af"
                    />
                    <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                    <Bar dataKey="价格偏低" fill="#16a34a" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="价格持平" fill="#0891b2" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="价格偏高" fill="#ca8a04" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500">
                  暂无平台比价数据
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.platformStats.map((platform) => {
              const total = platform.lower + platform.higher + platform.equal;
              return (
                <div key={platform.platformId} className="card p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">
                    {platform.platformName || "未知平台"}
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">总计比价</span>
                      <span className="font-medium">{total}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-primary-600">价格偏低 ✓</span>
                      <span className="font-medium text-primary-600">
                        {platform.lower}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-blue-600">价格持平</span>
                      <span className="font-medium text-blue-600">
                        {platform.equal}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-warning-600">价格偏高 ⚠</span>
                      <span className="font-medium text-warning-600">
                        {platform.higher}
                      </span>
                    </div>
                    {total > 0 && (
                      <div className="pt-2 border-t">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-500">优化率</span>
                          <span className="font-medium text-primary-600">
                            {((platform.lower / total) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-primary-500 h-2 rounded-full transition-all"
                            style={{
                              width: `${(platform.lower / total) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  subValue,
  color,
}: {
  icon: string;
  label: string;
  value: string;
  subValue: string;
  color: string;
}) {
  return (
    <div className={cn("card p-4", color)}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm opacity-80">{label}</div>
          <div className="text-2xl font-bold mt-1">{value}</div>
          <div className="text-xs opacity-70 mt-1">{subValue}</div>
        </div>
        <div className="text-2xl">{icon}</div>
      </div>
    </div>
  );
}

function TimelineItem({
  time,
  user,
  action,
  details,
  actionType,
}: {
  time: string;
  user: string;
  action: string;
  details: string;
  actionType: string;
}) {
  const getIcon = () => {
    switch (actionType) {
      case "create":
        return "➕";
      case "update_price":
        return "💰";
      case "sold":
        return "✅";
      case "batch_compare":
        return "🔍";
      case "delete":
        return "🗑️";
      default:
        return "📝";
    }
  };

  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-lg">
          {getIcon()}
        </div>
        <div className="flex-1 w-0.5 bg-gray-200 mt-2" />
      </div>
      <div className="flex-1 pb-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-medium text-gray-900">{user}</span>
          <span className="badge-info">{action}</span>
        </div>
        <div className="text-sm text-gray-500 mb-2">{time}</div>
        <div className="bg-gray-50 rounded-lg p-3">
          <pre className="text-xs text-gray-600 whitespace-pre-wrap font-mono">
            {details}
          </pre>
        </div>
      </div>
    </div>
  );
}
