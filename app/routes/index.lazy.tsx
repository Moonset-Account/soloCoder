import * as React from "react";
import { createLazyFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Plus,
  AlertTriangle,
  CheckCircle,
  Clock,
  Zap,
  Building2,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { cn } from "~/lib/utils";
import { formatDateTime } from "~/lib/utils";
import {
  ANOMALY_TYPES,
  RECORD_STATUS,
  TIME_RANGES,
  BUILDINGS,
} from "~/lib/constants";

export const Route = createLazyFileRoute("/")({
  component: Index,
});

type CurrentRecord = {
  id: number;
  dormitoryId: number;
  timestamp: string;
  currentValue: number;
  voltage: number;
  power: number;
  powerFactor: number;
  harmonicDistortion: number;
  isAnomaly: boolean;
  anomalyType: string | null;
  status: string;
  remark: string | null;
};

type Dormitory = {
  id: number;
  building: string;
  roomNumber: string;
  floor: number;
  status: string;
};

function Index() {
  const [timeRange, setTimeRange] = useState("24h");
  const [records, setRecords] = useState<any[]>([]);
  const [dormitories, setDormitories] = useState<Dormitory[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [editingRecord, setEditingRecord] = useState<any>(null);

  React.useEffect(() => {
    loadData();
  }, [timeRange]);

  async function loadData() {
    setLoading(true);
    try {
      const [recordsRes, dormitoriesRes, statsRes] = await Promise.all([
        fetch(`/api/records?timeRange=${timeRange}&limit=100`),
        fetch("/api/dormitories"),
        fetch(`/api/stats?timeRange=${timeRange}`),
      ]);

      const recordsData = await recordsRes.json();
      const dormitoriesData = await dormitoriesRes.json();
      const statsData = await statsRes.json();

      setRecords(recordsData);
      setDormitories(dormitoriesData);
      setStats(statsData);
    } catch (error) {
      console.error("加载数据失败:", error);
    } finally {
      setLoading(false);
    }
  }

  const filteredRecords = records.filter((r) => {
    if (selectedBuilding && r.dormitory?.building !== selectedBuilding)
      return false;
    if (selectedStatus && r.record.status !== selectedStatus) return false;
    return true;
  });

  async function handleSubmitRecord(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const data = {
      dormitoryId: parseInt(formData.get("dormitoryId") as string),
      currentValue: parseFloat(formData.get("currentValue") as string),
      voltage: parseFloat(formData.get("voltage") as string) || 220,
      power: parseFloat(formData.get("power") as string) || undefined,
      powerFactor: parseFloat(formData.get("powerFactor") as string) || undefined,
      harmonicDistortion:
        parseFloat(formData.get("harmonicDistortion") as string) || undefined,
      isAnomaly: formData.get("isAnomaly") === "on",
      anomalyType: (formData.get("anomalyType") as string) || undefined,
      remark: (formData.get("remark") as string) || undefined,
    };

    try {
      const res = await fetch("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        setShowAddModal(false);
        loadData();
      }
    } catch (error) {
      console.error("添加记录失败:", error);
    }
  }

  async function handleUpdateStatus(
    recordId: number,
    status: string,
    isAnomaly?: boolean
  ) {
    try {
      const res = await fetch(`/api/records/${recordId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          isAnomaly: isAnomaly !== undefined ? isAnomaly : undefined,
        }),
      });

      if (res.ok) {
        loadData();
        setEditingRecord(null);
      }
    } catch (error) {
      console.error("更新记录失败:", error);
    }
  }

  const getStatusBadge = (status: string) => {
    const statusInfo = RECORD_STATUS.find((s) => s.value === status);
    if (!statusInfo) return null;

    return (
      <span
        className={cn(
          "px-2 py-1 text-xs font-medium rounded-full",
          status === "pending" && "bg-yellow-100 text-yellow-700",
          status === "confirmed" && "bg-red-100 text-red-700",
          status === "resolved" && "bg-green-100 text-green-700",
          status === "false_alarm" && "bg-gray-100 text-gray-700"
        )}
      >
        {statusInfo.label}
      </span>
    );
  };

  const getAnomalyTypeLabel = (type: string) => {
    return ANOMALY_TYPES.find((t) => t.value === type)?.label || type;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">实时电流监测</h1>
          <p className="text-gray-500 mt-1">
            宿舍违规电器电流指纹实时监控与异常管理
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>录入记录</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">监测记录</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.totalRecords || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">异常记录</p>
              <p className="text-2xl font-bold text-red-600">
                {stats?.anomalyRecords || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">活跃告警</p>
              <p className="text-2xl font-bold text-orange-600">
                {stats?.activeAlerts || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">监控宿舍</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.dormitoriesCount || 0}
              </p>
            </div>
          </div>
        </div>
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

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700">状态:</label>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
          >
            <option value="">全部</option>
            {RECORD_STATUS.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">电流监测记录</h2>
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
                  电流(A)
                </th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  电压(V)
                </th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  异常类型
                </th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  状态
                </th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-gray-500">
                    暂无记录
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => (
                  <tr key={item.record.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 text-sm text-gray-600">
                      {formatDateTime(item.record.timestamp)}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-900">
                      {item.dormitory?.building} {item.dormitory?.roomNumber}
                    </td>
                    <td
                      className={cn(
                        "px-5 py-4 text-sm font-medium",
                        item.record.isAnomaly
                          ? "text-red-600"
                          : "text-gray-900"
                      )}
                    >
                      {item.record.currentValue?.toFixed(2)}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">
                      {item.record.voltage?.toFixed(1)}
                    </td>
                    <td className="px-5 py-4 text-sm">
                      {item.record.isAnomaly ? (
                        <span className="text-red-600">
                          {getAnomalyTypeLabel(item.record.anomalyType!)}
                        </span>
                      ) : (
                        <span className="text-green-600">正常</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {getStatusBadge(item.record.status)}
                    </td>
                    <td className="px-5 py-4">
                      {item.record.status === "pending" && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              handleUpdateStatus(item.record.id, "confirmed")
                            }
                            className="px-3 py-1 text-xs font-medium text-red-600 bg-red-50 rounded hover:bg-red-100 transition-colors"
                          >
                            确认异常
                          </button>
                          <button
                            onClick={() =>
                              handleUpdateStatus(item.record.id, "false_alarm", false)
                            }
                            className="px-3 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                          >
                            误报
                          </button>
                        </div>
                      )}
                      {item.record.status === "confirmed" && (
                        <button
                          onClick={() =>
                            handleUpdateStatus(item.record.id, "resolved")
                          }
                          className="px-3 py-1 text-xs font-medium text-green-600 bg-green-50 rounded hover:bg-green-100 transition-colors"
                        >
                          标记已处理
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">
                录入电流监测记录
              </h3>
            </div>
            <form onSubmit={handleSubmitRecord} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  宿舍
                </label>
                <select
                  name="dormitoryId"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">选择宿舍</option>
                  {dormitories.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.building} {d.roomNumber}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    电流 (A)
                  </label>
                  <input
                    type="number"
                    name="currentValue"
                    step="0.01"
                    min="0"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    电压 (V)
                  </label>
                  <input
                    type="number"
                    name="voltage"
                    step="0.1"
                    defaultValue="220"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    placeholder="220"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    功率 (W)
                  </label>
                  <input
                    type="number"
                    name="power"
                    step="0.1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    placeholder="可选"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    功率因数
                  </label>
                  <input
                    type="number"
                    name="powerFactor"
                    step="0.01"
                    min="0"
                    max="1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    placeholder="可选"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  谐波畸变 (%)
                </label>
                <input
                  type="number"
                  name="harmonicDistortion"
                  step="0.1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  placeholder="可选"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="isAnomaly"
                  id="isAnomaly"
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <label
                  htmlFor="isAnomaly"
                  className="text-sm font-medium text-gray-700"
                >
                  标记为异常
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  异常类型
                </label>
                <select
                  name="anomalyType"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">选择异常类型</option>
                  {ANOMALY_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  备注
                </label>
                <textarea
                  name="remark"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
                  placeholder="输入备注信息..."
                />
              </div>

              <div className="flex items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  提交
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
