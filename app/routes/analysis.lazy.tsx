import * as React from "react";
import { createLazyFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  TrendingUp,
  AlertCircle,
  Check,
  X,
  BarChart3,
  PieChart,
  LineChart as LineChartIcon,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
} from "recharts";
import { cn } from "~/lib/utils";
import { formatDateTime } from "~/lib/utils";
import {
  ANOMALY_TYPES,
  ALERT_SEVERITY,
  TIME_RANGES,
  BUILDINGS,
} from "~/lib/constants";

export const Route = createLazyFileRoute("/analysis")({
  component: Analysis,
});

function Analysis() {
  const [timeRange, setTimeRange] = useState("24h");
  const [stats, setStats] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBuilding, setSelectedBuilding] = useState("");
  const [selectedChart, setSelectedChart] = useState("trend");
  const [selectedAlertId, setSelectedAlertId] = useState<number | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");

  React.useEffect(() => {
    loadData();
  }, [timeRange]);

  async function loadData() {
    setLoading(true);
    try {
      const [statsRes, alertsRes] = await Promise.all([
        fetch(`/api/stats?timeRange=${timeRange}`),
        fetch("/api/alerts"),
      ]);

      const statsData = await statsRes.json();
      const alertsData = await alertsRes.json();

      setStats(statsData);
      setAlerts(alertsData);
    } catch (error) {
      console.error("加载数据失败:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleAlertAction(
    alertId: number,
    action: "acknowledge" | "resolve" | "dismiss"
  ) {
    const statusMap = {
      acknowledge: "acknowledged",
      resolve: "resolved",
      dismiss: "dismissed",
    };

    try {
      const res = await fetch(`/api/alerts/${alertId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: statusMap[action],
          resolutionNote: action === "resolve" ? resolutionNote : undefined,
        }),
      });

      if (res.ok) {
        loadData();
        setSelectedAlertId(null);
        setResolutionNote("");
      }
    } catch (error) {
      console.error("处理告警失败:", error);
    }
  }

  const getSeverityBadge = (severity: string) => {
    const severityInfo = ALERT_SEVERITY.find((s) => s.value === severity);
    if (!severityInfo) return null;

    return (
      <span className={cn("px-2 py-1 text-xs font-medium rounded-full", severityInfo.color)}>
        {severityInfo.label}
      </span>
    );
  };

  const getAlertStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      active: "bg-red-100 text-red-700",
      acknowledged: "bg-yellow-100 text-yellow-700",
      resolved: "bg-green-100 text-green-700",
      dismissed: "bg-gray-100 text-gray-700",
    };

    const labels: Record<string, string> = {
      active: "活跃",
      acknowledged: "已确认",
      resolved: "已解决",
      dismissed: "已忽略",
    };

    return (
      <span className={cn("px-2 py-1 text-xs font-medium rounded-full", colors[status])}>
        {labels[status]}
      </span>
    );
  };

  const COLORS = ["#3b82f6", "#ef4444", "#f59e0b", "#10b981"];

  const filteredAlerts = alerts.filter((a) => {
    if (selectedBuilding && a.dormitory?.building !== selectedBuilding)
      return false;
    return true;
  });

  const activeAlerts = filteredAlerts.filter((a) => a.alert.status === "active");
  const acknowledgedAlerts = filteredAlerts.filter(
    (a) => a.alert.status === "acknowledged"
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">趋势分析与告警处理</h1>
        <p className="text-gray-500 mt-1">
          电流数据多维度趋势分析与异常告警复盘
        </p>
      </div>

      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">时间范围:</label>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
          >
            {TIME_RANGES.map((range) => (
              <option key={range.value} value={range.value}>
                {range.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">楼栋:</label>
          <select
            value={selectedBuilding}
            onChange={(e) => setSelectedBuilding(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
          >
            <option value="">全部</option>
            {BUILDINGS.map((building) => (
              <option key={building} value={building}>
                {building}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm text-gray-500">图表类型:</span>
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setSelectedChart("trend")}
              className={cn(
                "flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                selectedChart === "trend"
                  ? "bg-white text-primary-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              <LineChartIcon className="w-4 h-4" />
              趋势
            </button>
            <button
              onClick={() => setSelectedChart("building")}
              className={cn(
                "flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                selectedChart === "building"
                  ? "bg-white text-primary-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              <BarChart3 className="w-4 h-4" />
              楼栋
            </button>
            <button
              onClick={() => setSelectedChart("severity")}
              className={cn(
                "flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                selectedChart === "severity"
                  ? "bg-white text-primary-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              <PieChart className="w-4 h-4" />
              告警
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">
            {selectedChart === "trend" && "电流趋势分析"}
            {selectedChart === "building" && "各楼栋异常分布"}
            {selectedChart === "severity" && "告警严重程度分布"}
          </h3>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            {selectedChart === "trend" && (
              <LineChart data={stats?.hourlyTrend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 12, fill: "#6b7280" }}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 12, fill: "#6b7280" }} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  name="总记录数"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="anomalies"
                  stroke="#ef4444"
                  strokeWidth={2}
                  name="异常数"
                  dot={{ fill: "#ef4444" }}
                />
              </LineChart>
            )}

            {selectedChart === "building" && (
              <BarChart data={stats?.buildingStats || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="building"
                  tick={{ fontSize: 12, fill: "#6b7280" }}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 12, fill: "#6b7280" }} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                  }}
                />
                <Legend />
                <Bar dataKey="total" fill="#3b82f6" name="总记录数" radius={[4, 4, 0, 0]} />
                <Bar dataKey="anomalies" fill="#ef4444" name="异常数" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}

            {selectedChart === "severity" && (
              <RechartsPieChart>
                <Pie
                  data={stats?.severityStats || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={120}
                  dataKey="count"
                  nameKey="severity"
                  label={({ name, percent }) =>
                    `${name === "low" ? "低" : name === "medium" ? "中" : name === "high" ? "高" : "紧急"} ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {(stats?.severityStats || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </RechartsPieChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <h3 className="font-semibold text-gray-900">待处理告警</h3>
              <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded-full">
                {activeAlerts.length}
              </span>
            </div>
          </div>
          <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
            {activeAlerts.length === 0 ? (
              <div className="px-5 py-10 text-center text-gray-500">暂无待处理告警</div>
            ) : (
              activeAlerts.map((item) => (
                <div key={item.alert.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900 text-sm">
                          {item.dormitory?.building} {item.dormitory?.roomNumber}
                        </span>
                        {getSeverityBadge(item.alert.severity)}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{item.alert.message}</p>
                      <p className="text-xs text-gray-400">
                        {formatDateTime(item.alert.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleAlertAction(item.alert.id, "acknowledge")}
                        className="p-2 text-yellow-600 bg-yellow-50 rounded-lg hover:bg-yellow-100 transition-colors"
                        title="确认告警"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleAlertAction(item.alert.id, "dismiss")}
                        className="p-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                        title="忽略"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-yellow-500" />
              <h3 className="font-semibold text-gray-900">已确认告警</h3>
              <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 text-xs font-medium rounded-full">
                {acknowledgedAlerts.length}
              </span>
            </div>
          </div>
          <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
            {acknowledgedAlerts.length === 0 ? (
              <div className="px-5 py-10 text-center text-gray-500">暂无已确认告警</div>
            ) : (
              acknowledgedAlerts.map((item) => (
                <div key={item.alert.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900 text-sm">
                          {item.dormitory?.building} {item.dormitory?.roomNumber}
                        </span>
                        {getSeverityBadge(item.alert.severity)}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{item.alert.message}</p>
                      <p className="text-xs text-gray-400">
                        {formatDateTime(item.alert.createdAt)}
                      </p>
                    </div>
                    {selectedAlertId === item.alert.id ? (
                      <div className="w-full">
                        <textarea
                          value={resolutionNote}
                          onChange={(e) => setResolutionNote(e.target.value)}
                          placeholder="输入处理结果..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none mb-2"
                          rows={2}
                        />
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleAlertAction(item.alert.id, "resolve")}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700 transition-colors"
                          >
                            确认解决
                          </button>
                          <button
                            onClick={() => {
                              setSelectedAlertId(null);
                              setResolutionNote("");
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setSelectedAlertId(item.alert.id)}
                        className="px-3 py-1.5 text-xs font-medium text-green-600 bg-green-50 rounded hover:bg-green-100 transition-colors"
                      >
                        标记已解决
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">全部告警记录</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  时间
                </th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  宿舍
                </th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  告警类型
                </th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  严重程度
                </th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  状态
                </th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  消息
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-gray-500">
                    暂无告警记录
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((item) => (
                  <tr key={item.alert.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 text-sm text-gray-600">
                      {formatDateTime(item.alert.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-900">
                      {item.dormitory?.building} {item.dormitory?.roomNumber}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">
                      {ANOMALY_TYPES.find((t) => t.value === item.alert.alertType)?.label ||
                        item.alert.alertType}
                    </td>
                    <td className="px-5 py-4">{getSeverityBadge(item.alert.severity)}</td>
                    <td className="px-5 py-4">{getAlertStatusBadge(item.alert.status)}</td>
                    <td className="px-5 py-4 text-sm text-gray-600">{item.alert.message}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
