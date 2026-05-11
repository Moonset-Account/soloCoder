import { useState } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { data, useLoaderData, useSearchParams } from "react-router";
import prisma from "~/lib/prisma";
import { requireRole } from "~/lib/auth.server";
import { Empty } from "~/components/State";
import {
  stockChangeTypeConfig,
  formatCurrency,
  formatNumber,
  materialCategoryConfig,
  formatDate,
} from "~/lib/config";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";

export async function loader({ request }: LoaderFunctionArgs) {
  await requireRole(request, ["ADMIN", "WAREHOUSE"]);

  const [materials, batches, receipts, stockChanges, stocks, alerts] = await Promise.all([
    prisma.material.findMany({ include: { stock: true } }),
    prisma.batch.findMany(),
    prisma.receipt.findMany({ include: { items: { include: { material: true } } } }),
    prisma.stockChange.findMany({
      include: { material: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.stock.findMany({ include: { material: true } }),
    prisma.alert.findMany(),
  ]);

  const categoryStats = computeCategoryStats(materials, stocks, batches);
  const consumptionTrend = computeConsumptionTrend(stockChanges);
  const receiptStats = computeReceiptStats(receipts);
  const lossAnalysis = computeLossAnalysis(stockChanges);
  const costAnalysis = computeCostAnalysis(materials, stocks, batches);

  return data({
    categoryStats,
    consumptionTrend,
    receiptStats,
    lossAnalysis,
    costAnalysis,
    materials,
    stocks,
    batches,
    totalAlerts: alerts.length,
    criticalAlerts: alerts.filter((a) => a.level === "CRITICAL").length,
  });
}

function computeCategoryStats(materials: any[], stocks: any[], batches: any[]) {
  const stats: Record<string, { count: number; totalQty: number; value: number }> = {};

  for (const material of materials) {
    const cat = material.category;
    if (!stats[cat]) stats[cat] = { count: 0, totalQty: 0, value: 0 };
    stats[cat].count++;
    const stock = stocks.find((s) => s.materialId === material.id);
    const qty = stock?.availableQty || 0;
    stats[cat].totalQty += qty;
    stats[cat].value += qty * material.unitPrice;
  }

  return Object.entries(stats).map(([name, data]) => ({
    name: materialCategoryConfig[name as string]?.label || name,
    count: data.count,
    quantity: data.totalQty,
    value: data.value,
    categoryKey: name,
  }));
}

function computeConsumptionTrend(stockChanges: any[]) {
  const byDay: Record<string, { inbound: number; outbound: number }> = {};

  for (const change of stockChanges) {
    const day = formatDate(change.createdAt);
    if (!byDay[day]) byDay[day] = { inbound: 0, outbound: 0 };
    if (change.changeType === "INBOUND" || change.changeType === "RETURN") {
      byDay[day].inbound += change.quantity;
    } else if (change.changeType === "OUTBOUND") {
      byDay[day].outbound += change.quantity;
    }
  }

  return Object.entries(byDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => ({
      date,
      入库: data.inbound,
      出库: data.outbound,
      净变化: data.inbound - data.outbound,
    }))
    .slice(-10);
}

function computeReceiptStats(receipts: any[]) {
  const byStatus: Record<string, number> = {
    DRAFT: 0,
    SUBMITTED: 0,
    APPROVED: 0,
    REJECTED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };

  for (const r of receipts) {
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  }

  return Object.entries(byStatus).map(([status, count]) => ({
    name: status,
    count,
  }));
}

function computeLossAnalysis(stockChanges: any[]) {
  const byMaterial: Record<string, { name: string; adjustment: number; total: number }> = {};

  for (const change of stockChanges) {
    const key = change.materialId;
    if (!byMaterial[key]) {
      byMaterial[key] = { name: change.material.name, adjustment: 0, total: 0 };
    }
    if (change.changeType === "ADJUSTMENT" && change.quantity < 0) {
      byMaterial[key].adjustment += Math.abs(change.quantity);
    }
    byMaterial[key].total += change.quantity;
  }

  return Object.values(byMaterial)
    .filter((m) => m.adjustment > 0)
    .sort((a, b) => b.adjustment - a.adjustment)
    .slice(0, 10);
}

function computeCostAnalysis(materials: any[], stocks: any[], batches: any[]) {
  let totalValue = 0;
  let totalSafetyValue = 0;
  let lowStockValue = 0;

  for (const material of materials) {
    const stock = stocks.find((s) => s.materialId === material.id);
    const qty = stock?.availableQty || 0;
    totalValue += qty * material.unitPrice;
    totalSafetyValue += material.safetyStock * material.unitPrice;
    if (qty <= material.safetyStock) {
      lowStockValue += (material.safetyStock - qty) * material.unitPrice;
    }
  }

  return { totalValue, totalSafetyValue, lowStockValue };
}

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4", "#84CC16"];

export default function AnalyticsPage() {
  const {
    categoryStats,
    consumptionTrend,
    receiptStats,
    lossAnalysis,
    costAnalysis,
    totalAlerts,
    criticalAlerts,
    materials,
    stocks,
    batches,
  } = useLoaderData<typeof loader>();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [hoveredData, setHoveredData] = useState<any>(null);

  const filteredCategoryStats = selectedCategory
    ? categoryStats.filter((c) => c.categoryKey === selectedCategory)
    : categoryStats;

  return (
    <div className="space-y-6 pb-16 md:pb-0">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">统计分析</h1>
        <p className="text-slate-500 mt-1">损耗统计、成本分析与历史追踪</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-5">
          <div className="text-sm text-slate-500">库存总价值</div>
          <div className="text-2xl font-bold text-blue-700 mt-1">
            {formatCurrency(costAnalysis.totalValue)}
          </div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-slate-500">安全库存价值</div>
          <div className="text-2xl font-bold text-green-700 mt-1">
            {formatCurrency(costAnalysis.totalSafetyValue)}
          </div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-slate-500">缺货缺口价值</div>
          <div className="text-2xl font-bold text-red-700 mt-1">
            {formatCurrency(costAnalysis.lowStockValue)}
          </div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-slate-500">预警总数</div>
          <div className="text-2xl font-bold text-orange-700 mt-1">
            {totalAlerts} <span className="text-sm">({criticalAlerts} 严重)</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-lg font-semibold mb-4">库存分类统计（点击可联动筛选）</h3>
          {categoryStats.length === 0 ? (
            <Empty title="暂无数据" icon="📊" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={filteredCategoryStats}
                  onClick={(data) => {
                    if (data?.activePayload?.[0]?.payload?.categoryKey) {
                      const key = data.activePayload[0].payload.categoryKey;
                      setSelectedCategory(selectedCategory === key ? null : key);
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value: number, name: string) => [
                      name === "value" ? formatCurrency(value) : formatNumber(value),
                      name === "count" ? "种类" : name === "quantity" ? "数量" : "价值",
                    ]}
                  />
                  <Legend />
                  <Bar dataKey="count" name="种类数" fill="#3B82F6" cursor="pointer" />
                  <Bar dataKey="quantity" name="库存数量" fill="#10B981" cursor="pointer" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {selectedCategory && (
            <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <span>已筛选: {materialCategoryConfig[selectedCategory as string]?.label}</span>
              <button
                onClick={() => setSelectedCategory(null)}
                className="text-blue-600 hover:underline"
              >
                清除筛选
              </button>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="text-lg font-semibold mb-4">库存价值分布</h3>
          {categoryStats.length === 0 ? (
            <Empty title="暂无数据" icon="📊" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={100}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                    onClick={(data) => {
                      const key = data.categoryKey;
                      setSelectedCategory(selectedCategory === key ? null : key);
                    }}
                    cursor="pointer"
                  >
                    {categoryStats.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => [formatCurrency(value), "价值"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="text-lg font-semibold mb-4">出入库趋势（最近10天）</h3>
          {consumptionTrend.length === 0 ? (
            <Empty title="暂无数据" icon="📈" description="暂无库存变动记录" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={consumptionTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="入库" stroke="#10B981" strokeWidth={2} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="出库" stroke="#EF4444" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="text-lg font-semibold mb-4">损耗分析（盘点调整）</h3>
          {lossAnalysis.length === 0 ? (
            <Empty title="暂无损耗数据" icon="✅" description="没有盘点调整记录" />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={lossAnalysis} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="adjustment" name="损耗数量" fill="#F59E0B" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {selectedCategory && (
        <CategoryDetail
          categoryKey={selectedCategory}
          materials={materials}
          stocks={stocks}
          batches={batches}
        />
      )}

      <div className="card p-5">
        <h3 className="text-lg font-semibold mb-4">Top 10 高价值材料</h3>
        {(() => {
          const sorted = materials
            .map((m: any) => {
              const stock = stocks.find((s: any) => s.materialId === m.id);
              return {
                ...m,
                availableQty: stock?.availableQty || 0,
                totalValue: (stock?.availableQty || 0) * m.unitPrice,
              };
            })
            .sort((a: any, b: any) => b.totalValue - a.totalValue)
            .slice(0, 10);

          return (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>材料</th>
                    <th>类别</th>
                    <th>可用库存</th>
                    <th>单价</th>
                    <th>库存价值</th>
                    <th>安全线</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((m: any) => (
                    <tr key={m.id}>
                      <td>
                        <div className="font-medium">{m.name}</div>
                        <div className="text-xs text-slate-500 font-mono">{m.code}</div>
                      </td>
                      <td>
                        <span className={`w-2 h-2 rounded-full inline-block mr-2 ${materialCategoryConfig[m.category as string]?.color}`} />
                        {materialCategoryConfig[m.category as string]?.label}
                      </td>
                      <td>
                        {m.availableQty} {m.unit}
                      </td>
                      <td>{formatCurrency(m.unitPrice)}</td>
                      <td className="font-semibold">{formatCurrency(m.totalValue)}</td>
                      <td>
                        {m.safetyStock} {m.unit}
                      </td>
                      <td>
                        <span className={`badge ${
                          m.availableQty === 0
                            ? "bg-red-100 text-red-800"
                            : m.availableQty <= m.safetyStock
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-green-100 text-green-800"
                        }`}>
                          {m.availableQty === 0 ? "缺货" : m.availableQty <= m.safetyStock ? "不足" : "正常"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>
    </div>
  );
}

function CategoryDetail({
  categoryKey,
  materials,
  stocks,
  batches,
}: {
  categoryKey: string;
  materials: any[];
  stocks: any[];
  batches: any[];
}) {
  const categoryMaterials = materials.filter((m) => m.category === categoryKey);
  const categoryLabel = materialCategoryConfig[categoryKey as string]?.label || categoryKey;

  const totalQty = categoryMaterials.reduce((sum, m) => {
    const stock = stocks.find((s) => s.materialId === m.id);
    return sum + (stock?.availableQty || 0);
  }, 0);

  const totalValue = categoryMaterials.reduce((sum, m) => {
    const stock = stocks.find((s) => s.materialId === m.id);
    return sum + (stock?.availableQty || 0) * m.unitPrice;
  }, 0);

  return (
    <div className="card p-5 border-2 border-blue-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">
          <span className="text-blue-600">{categoryLabel}</span> 分类详情
        </h3>
        <div className="flex items-center gap-4 text-sm">
          <span>材料: <b>{categoryMaterials.length}</b> 种</span>
          <span>总库存: <b>{formatNumber(totalQty)}</b></span>
          <span>总价值: <b>{formatCurrency(totalValue)}</b></span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {categoryMaterials.map((m) => {
          const stock = stocks.find((s) => s.materialId === m.id);
          const availableQty = stock?.availableQty || 0;
          const value = availableQty * m.unitPrice;
          const isLow = availableQty <= m.safetyStock;
          const matBatches = batches.filter((b) => b.materialId === m.id);

          return (
            <div
              key={m.id}
              className={`p-4 rounded-lg border ${
                isLow ? "border-yellow-200 bg-yellow-50" : "border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="font-medium">{m.name}</div>
                {isLow && (
                  <span className="badge bg-yellow-100 text-yellow-800 text-xs">库存不足</span>
                )}
              </div>
              <div className="text-xs text-slate-500 font-mono mt-0.5">{m.code}</div>
              <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
                <div>
                  <span className="text-slate-500">库存</span>
                  <div className={`font-semibold ${isLow ? "text-yellow-700" : "text-slate-900"}`}>
                    {availableQty} {m.unit}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">价值</span>
                  <div className="font-semibold">{formatCurrency(value)}</div>
                </div>
              </div>
              <div className="mt-2 text-xs text-slate-500">
                安全线: {m.safetyStock} {m.unit} · 批次: {matBatches.length}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
