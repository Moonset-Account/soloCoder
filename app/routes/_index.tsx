import type { LoaderFunctionArgs } from "react-router";
import { data, Link, useLoaderData } from "react-router";
import prisma from "~/lib/prisma";
import { requireUser } from "~/lib/auth.server";
import { Empty, Loading } from "~/components/State";
import {
  batchStatusConfig,
  receiptStatusConfig,
  alertLevelConfig,
  formatCurrency,
  formatDate,
} from "~/lib/config";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requireUser(request);

  const [
    totalMaterials,
    totalBatches,
    lowStockBatches,
    outOfStockBatches,
    activeReceipts,
    unreadAlerts,
    criticalAlerts,
    recentBatches,
    recentReceipts,
    recentAlerts,
  ] = await Promise.all([
    prisma.material.count(),
    prisma.batch.count(),
    prisma.batch.count({ where: { status: "LOW_STOCK" } }),
    prisma.batch.count({ where: { status: "OUT_OF_STOCK" } }),
    prisma.receipt.count({
      where: { status: { in: ["SUBMITTED", "APPROVED"] } },
    }),
    prisma.alert.count({ where: { isRead: false } }),
    prisma.alert.count({ where: { level: "CRITICAL", isResolved: false } }),
    prisma.batch.findMany({
      include: { material: true },
      orderBy: { inboundDate: "desc" },
      take: 5,
    }),
    prisma.receipt.findMany({
      include: { operator: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.alert.findMany({
      include: { material: true },
      where: { isResolved: false },
      orderBy: [{ level: "desc" }, { createdAt: "desc" }],
      take: 5,
    }),
  ]);

  return data({
    user,
    stats: {
      totalMaterials,
      totalBatches,
      lowStockBatches,
      outOfStockBatches,
      activeReceipts,
      unreadAlerts,
      criticalAlerts,
    },
    recentBatches,
    recentReceipts,
    recentAlerts,
  });
}

export default function HomePage() {
  const { stats, recentBatches, recentReceipts, recentAlerts } = useLoaderData<typeof loader>();

  const statCards = [
    { label: "材料种类", value: stats.totalMaterials, icon: "📦", color: "bg-blue-50 text-blue-700" },
    { label: "在库批次", value: stats.totalBatches, icon: "🔢", color: "bg-green-50 text-green-700" },
    { label: "库存不足", value: stats.lowStockBatches, icon: "⚠️", color: "bg-yellow-50 text-yellow-700" },
    { label: "缺货预警", value: stats.outOfStockBatches, icon: "🚨", color: "bg-red-50 text-red-700" },
    { label: "待处理单据", value: stats.activeReceipts, icon: "📝", color: "bg-purple-50 text-purple-700" },
    { label: "未读预警", value: stats.unreadAlerts, icon: "🔔", color: "bg-orange-50 text-orange-700" },
  ];

  return (
    <div className="space-y-6 pb-16 md:pb-0">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">工作台</h1>
        <p className="text-slate-500 mt-1">模具厂领料系统概览</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card) => (
          <Link
            key={card.label}
            to={
              card.label === "材料种类"
                ? "/inventory"
                : card.label === "在库批次" || card.label === "库存不足" || card.label === "缺货预警"
                ? "/batches"
                : card.label === "待处理单据"
                ? "/receipts"
                : "/alerts"
            }
            className={`card p-4 hover:shadow-md transition-shadow ${card.color}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">{card.value}</div>
                <div className="text-sm mt-1 opacity-80">{card.label}</div>
              </div>
              <span className="text-3xl opacity-70">{card.icon}</span>
            </div>
          </Link>
        ))}
      </div>

      {stats.criticalAlerts > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <span className="text-2xl">🚨</span>
          <div className="flex-1">
            <div className="font-semibold text-red-800">存在严重预警</div>
            <div className="text-sm text-red-600">有 {stats.criticalAlerts} 条严重预警需要立即处理</div>
          </div>
          <Link to="/alerts" className="btn-danger text-sm">
            查看
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">最近入库批次</h2>
            <Link to="/batches" className="text-sm text-blue-600 hover:underline">
              查看全部 →
            </Link>
          </div>
          {recentBatches.length === 0 ? (
            <Empty title="暂无批次数据" icon="📦" />
          ) : (
            <div className="space-y-3">
              {recentBatches.map((batch) => (
                <div
                  key={batch.id}
                  className={`p-3 rounded-lg border ${
                    batch.status === "LOW_STOCK" || batch.status === "OUT_OF_STOCK"
                      ? "border-yellow-200 bg-yellow-50"
                      : "border-slate-100 bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{batch.material.name}</div>
                    <span className={`badge ${batchStatusConfig[batch.status].className}`}>
                      {batchStatusConfig[batch.status].label}
                    </span>
                  </div>
                  <div className="text-sm text-slate-500 mt-1">
                    {batch.batchNo} · 剩余 {batch.remainingQty} {batch.material.unit}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    入库 {formatDate(batch.inboundDate)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">最新预警</h2>
            <Link to="/alerts" className="text-sm text-blue-600 hover:underline">
              查看全部 →
            </Link>
          </div>
          {recentAlerts.length === 0 ? (
            <Empty title="暂无预警" icon="✅" description="系统运行良好" />
          ) : (
            <div className="space-y-3">
              {recentAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border ${
                    alert.level === "CRITICAL"
                      ? "border-red-200 bg-red-50"
                      : alert.level === "WARNING"
                      ? "border-yellow-200 bg-yellow-50"
                      : "border-blue-200 bg-blue-50"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span>{alertLevelConfig[alert.level].icon}</span>
                    <div className="flex-1">
                      <div className="font-medium">{alert.title}</div>
                      <div className="text-sm text-slate-500 mt-1">{alert.message}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">最近领料单据</h2>
          <Link to="/receipts" className="text-sm text-blue-600 hover:underline">
            查看全部 →
          </Link>
        </div>
        {recentReceipts.length === 0 ? (
          <Empty title="暂无单据" icon="📝" />
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>单据号</th>
                  <th className="hidden md:table-cell">标题</th>
                  <th>申请人</th>
                  <th>状态</th>
                  <th className="hidden md:table-cell">数量</th>
                  <th className="hidden lg:table-cell">时间</th>
                </tr>
              </thead>
              <tbody>
                {recentReceipts.map((receipt) => (
                  <tr key={receipt.id}>
                    <td className="font-mono text-sm">{receipt.receiptNo}</td>
                    <td className="hidden md:table-cell">{receipt.title}</td>
                    <td>{receipt.operator.name}</td>
                    <td>
                      <span className={`badge ${receiptStatusConfig[receipt.status].className}`}>
                        {receiptStatusConfig[receipt.status].label}
                      </span>
                    </td>
                    <td className="hidden md:table-cell">{receipt.totalQuantity}</td>
                    <td className="hidden lg:table-cell text-sm text-slate-500">
                      {formatDate(receipt.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
