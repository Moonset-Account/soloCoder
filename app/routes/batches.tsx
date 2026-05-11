import { useState } from "react";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { data, Form, useLoaderData, useSearchParams, useActionData, useNavigation } from "react-router";
import prisma from "~/lib/prisma";
import { requireUser, canManageInbound } from "~/lib/auth.server";
import { Empty } from "~/components/State";
import {
  batchStatusConfig,
  formatDate,
  daysBetween,
  BATCH_STATUSES,
} from "~/lib/config";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);
  const search = url.searchParams.get("search") || "";
  const status = url.searchParams.get("status") || "";
  const highlight = url.searchParams.get("highlight") || "";

  const where: any = {};
  if (search) {
    where.OR = [
      { batchNo: { contains: search } },
      { supplier: { contains: search } },
      { material: { name: { contains: search } } },
      { material: { code: { contains: search } } },
    ];
  }
  if (status) {
    where.status = status;
  }

  const batches = await prisma.batch.findMany({
    where,
    include: { material: true },
    orderBy: [
      { status: "asc" },
      { inboundDate: "desc" },
    ],
  });

  const materials = await prisma.material.findMany({
    select: { id: true, name: true, code: true, unit: true, safetyStock: true },
  });

  const now = new Date();

  const stats = {
    total: batches.length,
    inStock: batches.filter((b) => b.status === "IN_STOCK").length,
    lowStock: batches.filter((b) => b.status === "LOW_STOCK").length,
    outOfStock: batches.filter((b) => b.status === "OUT_OF_STOCK").length,
    expired: batches.filter((b) => b.status === "EXPIRED").length,
  };

  return data({
    user,
    batches,
    materials,
    stats,
    canManage: canManageInbound(user.role),
    search,
    status,
    highlight,
    now: now.toISOString(),
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const user = await requireUser(request);
  if (!canManageInbound(user.role)) {
    return data({ error: "无权限操作" }, { status: 403 });
  }

  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "inbound") {
    const materialId = formData.get("materialId") as string;
    const batchNo = formData.get("batchNo") as string;
    const quantity = parseInt(formData.get("quantity") as string);
    const supplier = formData.get("supplier") as string;
    const location = formData.get("location") as string;
    const expiryDays = parseInt(formData.get("expiryDays") as string) || 0;

    if (!materialId || !batchNo || isNaN(quantity) || quantity <= 0) {
      return data({ error: "请填写完整信息" }, { status: 400 });
    }

    const existing = await prisma.batch.findUnique({ where: { batchNo } });
    if (existing) {
      return data({ error: "批次号已存在" }, { status: 400 });
    }

    const material = await prisma.material.findUnique({ where: { id: materialId } });
    if (!material) {
      return data({ error: "材料不存在" }, { status: 400 });
    }

    const inboundDate = new Date();
    const expiryDate = expiryDays > 0
      ? new Date(inboundDate.getTime() + expiryDays * 24 * 60 * 60 * 1000)
      : null;

    const batch = await prisma.batch.create({
      data: {
        batchNo,
        materialId,
        quantity,
        remainingQty: quantity,
        inboundDate,
        expiryDate,
        supplier,
        location,
        status: quantity <= material.safetyStock ? "LOW_STOCK" : "IN_STOCK",
      },
    });

    const stock = await prisma.stock.findUnique({ where: { materialId } });
    if (stock) {
      await prisma.stock.update({
        where: { materialId },
        data: {
          totalQty: stock.totalQty + quantity,
          availableQty: stock.availableQty + quantity,
        },
      });
    } else {
      await prisma.stock.create({
        data: { materialId, totalQty: quantity, availableQty: quantity, reservedQty: 0 },
      });
    }

    await prisma.stockChange.create({
      data: {
        materialId,
        batchId: batch.id,
        changeType: "INBOUND",
        quantity,
        beforeQty: stock?.availableQty || 0,
        afterQty: (stock?.availableQty || 0) + quantity,
        operatorId: user.id,
        remark: "新批次入库",
      },
    });

    return data({ success: true, message: "入库成功" });
  }

  if (intent === "freeze") {
    const batchId = formData.get("batchId") as string;
    await prisma.batch.update({
      where: { id: batchId },
      data: { status: "FROZEN" },
    });
    return data({ success: true, message: "批次已冻结" });
  }

  if (intent === "unfreeze") {
    const batchId = formData.get("batchId") as string;
    const batch = await prisma.batch.findUnique({
      where: { id: batchId },
      include: { material: true },
    });
    if (!batch) return data({ error: "批次不存在" }, { status: 400 });

    let newStatus: string = "IN_STOCK";
    if (batch.remainingQty === 0) newStatus = "OUT_OF_STOCK";
    else if (batch.remainingQty <= batch.material.safetyStock) newStatus = "LOW_STOCK";

    await prisma.batch.update({ where: { id: batchId }, data: { status: newStatus } });
    return data({ success: true, message: "批次已解冻" });
  }

  return data({ error: "未知操作" }, { status: 400 });
}

export default function BatchesPage() {
  const {
    batches,
    materials,
    stats,
    canManage,
    search,
    status,
    highlight,
  } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showInboundModal, setShowInboundModal] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<any>(null);

  const isSubmitting = navigation.state === "submitting";

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    setSearchParams(params);
  };

  const getHighlightClass = (batch: any) => {
    if (!highlight) return "";
    if (highlight === "low" && batch.status === "LOW_STOCK") return "ring-2 ring-yellow-400";
    if (highlight === "out" && batch.status === "OUT_OF_STOCK") return "ring-2 ring-red-400";
    if (highlight === "expiring" && batch.expiryDate) {
      const days = daysBetween(new Date(), new Date(batch.expiryDate));
      if (days <= 30 && days > 0) return "ring-2 ring-orange-400";
    }
    return "";
  };

  const statuses = BATCH_STATUSES;

  return (
    <div className="space-y-6 pb-16 md:pb-0">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">批次追踪</h1>
          <p className="text-slate-500 mt-1">入库批次管理与状态追踪</p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowInboundModal(true)}
            className="btn-primary"
          >
            <span className="mr-2">+</span>
            批次入库
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div
          onClick={() => updateFilter("status", "")}
          className={`card p-4 cursor-pointer hover:shadow-md transition-shadow ${!status ? "ring-2 ring-blue-500" : ""}`}
        >
          <div className="text-2xl font-bold text-slate-900">{stats.total}</div>
          <div className="text-sm text-slate-500">全部批次</div>
        </div>
        <div
          onClick={() => updateFilter("status", "IN_STOCK")}
          className={`card p-4 cursor-pointer hover:shadow-md transition-shadow bg-green-50 ${status === "IN_STOCK" ? "ring-2 ring-green-500" : ""}`}
        >
          <div className="text-2xl font-bold text-green-700">{stats.inStock}</div>
          <div className="text-sm text-green-600">正常库存</div>
        </div>
        <div
          onClick={() => updateFilter("status", "LOW_STOCK")}
          className={`card p-4 cursor-pointer hover:shadow-md transition-shadow bg-yellow-50 ${status === "LOW_STOCK" ? "ring-2 ring-yellow-500" : ""}`}
        >
          <div className="text-2xl font-bold text-yellow-700">{stats.lowStock}</div>
          <div className="text-sm text-yellow-600">库存不足</div>
        </div>
        <div
          onClick={() => updateFilter("status", "OUT_OF_STOCK")}
          className={`card p-4 cursor-pointer hover:shadow-md transition-shadow bg-red-50 ${status === "OUT_OF_STOCK" ? "ring-2 ring-red-500" : ""}`}
        >
          <div className="text-2xl font-bold text-red-700">{stats.outOfStock}</div>
          <div className="text-sm text-red-600">已用完</div>
        </div>
        <div
          onClick={() => updateFilter("status", "EXPIRED")}
          className={`card p-4 cursor-pointer hover:shadow-md transition-shadow bg-slate-100 ${status === "EXPIRED" ? "ring-2 ring-slate-500" : ""}`}
        >
          <div className="text-2xl font-bold text-slate-700">{stats.expired}</div>
          <div className="text-sm text-slate-500">已过期</div>
        </div>
      </div>

      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="搜索批次号/材料/供应商..."
            className="input"
            value={search}
            onChange={(e) => updateFilter("search", e.target.value)}
          />
          <select
            className="input"
            value={status}
            onChange={(e) => updateFilter("status", e.target.value)}
          >
            <option value="">全部状态</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {batchStatusConfig[s].label}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={highlight}
            onChange={(e) => updateFilter("highlight", e.target.value)}
          >
            <option value="">无高亮</option>
            <option value="low">高亮低库存</option>
            <option value="out">高亮缺货</option>
            <option value="expiring">高亮即将过期</option>
          </select>
          <button
            onClick={() => setSearchParams({})}
            className="btn-secondary"
          >
            重置
          </button>
        </div>
      </div>

      {actionData?.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {actionData.error}
        </div>
      )}
      {actionData?.success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
          {actionData.message}
        </div>
      )}

      {batches.length === 0 ? (
        <Empty title="未找到批次" icon="🔢" description="尝试调整筛选条件" />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>批次号</th>
                <th>材料</th>
                <th className="hidden md:table-cell">供应商</th>
                <th>入库数量</th>
                <th>剩余数量</th>
                <th>状态</th>
                <th className="hidden lg:table-cell">入库日期</th>
                <th className="hidden xl:table-cell">库位</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((batch) => {
                const usageRate = batch.quantity > 0
                  ? ((batch.quantity - batch.remainingQty) / batch.quantity * 100).toFixed(0)
                  : 0;
                return (
                  <tr
                    key={batch.id}
                    className={`${
                      batch.status === "OUT_OF_STOCK"
                        ? "bg-red-50/50"
                        : batch.status === "LOW_STOCK"
                        ? "bg-yellow-50/50"
                        : ""
                    } ${getHighlightClass(batch)}`}
                  >
                    <td className="font-mono text-sm font-medium">{batch.batchNo}</td>
                    <td>
                      <div className="font-medium">{batch.material.name}</div>
                      <div className="text-xs text-slate-500">{batch.material.code}</div>
                    </td>
                    <td className="hidden md:table-cell text-slate-600">
                      {batch.supplier || "-"}
                    </td>
                    <td>
                      {batch.quantity} {batch.material.unit}
                    </td>
                    <td>
                      <div className="font-medium">{batch.remainingQty} {batch.material.unit}</div>
                      <div className="w-20 h-1.5 bg-slate-200 rounded-full mt-1">
                        <div
                          className={`h-full rounded-full ${
                            batch.remainingQty === 0
                              ? "bg-red-500"
                              : batch.remainingQty <= batch.material.safetyStock
                              ? "bg-yellow-500"
                              : "bg-green-500"
                          }`}
                          style={{ width: `${100 - Number(usageRate)}%` }}
                        />
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${batchStatusConfig[batch.status].className}`}>
                        {batchStatusConfig[batch.status].label}
                      </span>
                    </td>
                    <td className="hidden lg:table-cell text-sm text-slate-500">
                      {formatDate(batch.inboundDate)}
                    </td>
                    <td className="hidden xl:table-cell text-slate-600">
                      {batch.location || "-"}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedBatch(batch)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          详情
                        </button>
                        {canManage && batch.status !== "FROZEN" && (
                          <Form method="post" className="inline">
                            <input type="hidden" name="intent" value="freeze" />
                            <input type="hidden" name="batchId" value={batch.id} />
                            <button
                              type="submit"
                              className="text-slate-600 hover:text-slate-800 text-sm"
                            >
                              冻结
                            </button>
                          </Form>
                        )}
                        {canManage && batch.status === "FROZEN" && (
                          <Form method="post" className="inline">
                            <input type="hidden" name="intent" value="unfreeze" />
                            <input type="hidden" name="batchId" value={batch.id} />
                            <button
                              type="submit"
                              className="text-green-600 hover:text-green-800 text-sm"
                            >
                              解冻
                            </button>
                          </Form>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showInboundModal && (
        <InboundModal
          materials={materials}
          onClose={() => setShowInboundModal(false)}
          isSubmitting={isSubmitting}
        />
      )}

      {selectedBatch && (
        <BatchDetailModal
          batch={selectedBatch}
          onClose={() => setSelectedBatch(null)}
        />
      )}
    </div>
  );
}

function InboundModal({
  materials,
  onClose,
  isSubmitting,
}: {
  materials: any[];
  onClose: () => void;
  isSubmitting: boolean;
}) {
  const now = new Date();
  const batchNo = `B-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${String(Math.floor(Math.random() * 900) + 100)}`;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">批次入库</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              ✕
            </button>
          </div>
        </div>
        <Form method="post" className="p-5 space-y-4">
          <input type="hidden" name="intent" value="inbound" />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">材料 *</label>
              <select name="materialId" className="input" required>
                <option value="">请选择材料</option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} - {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">批次号 *</label>
              <input name="batchNo" className="input font-mono" defaultValue={batchNo} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">入库数量 *</label>
              <input name="quantity" type="number" min="1" className="input" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">供应商</label>
              <input name="supplier" className="input" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">库位</label>
              <input name="location" className="input" placeholder="如：A-01-01" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">保质期(天)</label>
              <input name="expiryDays" type="number" min="0" className="input" placeholder="0表示无保质期" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              取消
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? "提交中..." : "确认入库"}
            </button>
          </div>
        </Form>
      </div>
    </div>
  );
}

function BatchDetailModal({ batch, onClose }: { batch: any; onClose: () => void }) {
  const usageRate = batch.quantity > 0
    ? ((batch.quantity - batch.remainingQty) / batch.quantity * 100).toFixed(1)
    : 0;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">批次详情</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              ✕
            </button>
          </div>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-lg">{batch.batchNo}</span>
            <span className={`badge ${batchStatusConfig[batch.status].className} text-sm`}>
              {batchStatusConfig[batch.status].label}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-slate-500">材料</div>
              <div className="font-medium">{batch.material.name}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">材料编号</div>
              <div className="font-mono">{batch.material.code}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">入库数量</div>
              <div>{batch.quantity} {batch.material.unit}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">剩余数量</div>
              <div className={batch.remainingQty === 0 ? "text-red-600 font-medium" : ""}>
                {batch.remainingQty} {batch.material.unit}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">入库日期</div>
              <div>{formatDate(batch.inboundDate)}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">库位</div>
              <div>{batch.location || "-"}</div>
            </div>
          </div>
          <div className="bg-slate-50 rounded-lg p-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-600">使用进度</span>
              <span className="font-medium">{usageRate}%</span>
            </div>
            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  batch.remainingQty === 0
                    ? "bg-red-500"
                    : batch.remainingQty <= batch.material.safetyStock
                    ? "bg-yellow-500"
                    : "bg-green-500"
                }`}
                style={{ width: `${100 - Number(usageRate)}%` }}
              />
            </div>
          </div>
          {batch.remark && (
            <div className="bg-yellow-50 rounded-lg p-3 text-sm text-yellow-800">
              <span className="font-medium">备注：</span>
              {batch.remark}
            </div>
          )}
          <div className="flex justify-end pt-2">
            <button onClick={onClose} className="btn-secondary">
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
