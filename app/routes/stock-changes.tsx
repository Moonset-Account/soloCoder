import { useState } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { data, useLoaderData, useSearchParams } from "react-router";
import prisma from "~/lib/prisma";
import { requireUser } from "~/lib/auth.server";
import { Empty } from "~/components/State";
import {
  stockChangeTypeConfig,
  formatDateTime,
  STOCK_CHANGE_TYPES,
} from "~/lib/config";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);
  const search = url.searchParams.get("search") || "";
  const type = url.searchParams.get("type") || "";

  const where: any = {};
  if (search) {
    where.OR = [
      { material: { name: { contains: search } } },
      { material: { code: { contains: search } } },
      { operator: { name: { contains: search } } },
      { remark: { contains: search } },
    ];
  }
  if (type) {
    where.changeType = type;
  }

  const stockChanges = await prisma.stockChange.findMany({
    where,
    include: { material: true, batch: true, operator: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const materials = await prisma.material.findMany({
    select: { id: true, name: true, code: true },
  });

  const types = STOCK_CHANGE_TYPES;

  return data({
    user,
    stockChanges,
    materials,
    types,
    search,
    type,
  });
}

export default function StockChangesPage() {
  const { stockChanges, types, search, type } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    setSearchParams(params);
  };

  const changeStats = {
    total: stockChanges.length,
    inbound: stockChanges.filter((c) => c.changeType === "INBOUND").length,
    outbound: stockChanges.filter((c) => c.changeType === "OUTBOUND").length,
    adjustment: stockChanges.filter((c) => c.changeType === "ADJUSTMENT").length,
  };

  return (
    <div className="space-y-6 pb-16 md:pb-0">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">库存变更</h1>
        <p className="text-slate-500 mt-1">库存变动历史记录追踪</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card p-4">
          <div className="text-2xl font-bold text-slate-900">{changeStats.total}</div>
          <div className="text-sm text-slate-500">总计变更</div>
        </div>
        <div className="card p-4 bg-green-50">
          <div className="text-2xl font-bold text-green-700">{changeStats.inbound}</div>
          <div className="text-sm text-green-600">入库</div>
        </div>
        <div className="card p-4 bg-red-50">
          <div className="text-2xl font-bold text-red-700">{changeStats.outbound}</div>
          <div className="text-sm text-red-600">出库</div>
        </div>
        <div className="card p-4 bg-slate-50">
          <div className="text-2xl font-bold text-slate-700">{changeStats.adjustment}</div>
          <div className="text-sm text-slate-500">调整</div>
        </div>
      </div>

      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="搜索材料/操作员/备注..."
            className="input"
            value={search}
            onChange={(e) => updateFilter("search", e.target.value)}
          />
          <select
            className="input"
            value={type}
            onChange={(e) => updateFilter("type", e.target.value)}
          >
            <option value="">全部类型</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {stockChangeTypeConfig[t].label}
              </option>
            ))}
          </select>
          <button
            onClick={() => setSearchParams({})}
            className="btn-secondary"
          >
            重置筛选
          </button>
        </div>
      </div>

      {stockChanges.length === 0 ? (
        <Empty title="暂无库存变更记录" icon="📊" description="系统将自动记录所有库存变动" />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>时间</th>
                <th>类型</th>
                <th>材料</th>
                <th>批次</th>
                <th>变动数量</th>
                <th>变动前</th>
                <th>变动后</th>
                <th className="hidden md:table-cell">操作员</th>
                <th className="hidden lg:table-cell">备注</th>
              </tr>
            </thead>
            <tbody>
              {stockChanges.map((change) => {
                const config = stockChangeTypeConfig[change.changeType];
                return (
                  <tr key={change.id}>
                    <td className="text-sm text-slate-500 whitespace-nowrap">
                      {formatDateTime(change.createdAt)}
                    </td>
                    <td>
                      <span className={`badge ${change.changeType === "INBOUND" || change.changeType === "RETURN" ? "bg-green-100 text-green-800" : change.changeType === "OUTBOUND" ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-700"}`}>
                        {config.label}
                      </span>
                    </td>
                    <td>
                      <div className="font-medium">{change.material.name}</div>
                      <div className="text-xs text-slate-500">{change.material.code}</div>
                    </td>
                    <td className="font-mono text-sm text-slate-600">
                      {change.batch?.batchNo || "-"}
                    </td>
                    <td className={`font-medium ${config.className}`}>
                      {config.sign}{change.quantity} {change.material.unit}
                    </td>
                    <td>{change.beforeQty} {change.material.unit}</td>
                    <td>{change.afterQty} {change.material.unit}</td>
                    <td className="hidden md:table-cell">{change.operator.name}</td>
                    <td className="hidden lg:table-cell text-sm text-slate-500">
                      {change.remark || "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
