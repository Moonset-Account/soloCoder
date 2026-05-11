import { useState } from "react";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { data, Form, useLoaderData, useSearchParams, useActionData, useNavigation } from "react-router";
import prisma from "~/lib/prisma";
import { requireUser, canApproveReceipt, canManageReceipt } from "~/lib/auth.server";
import { Empty } from "~/components/State";
import {
  receiptStatusConfig,
  formatDateTime,
  formatCurrency,
  RECEIPT_STATUSES,
} from "~/lib/config";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);
  const search = url.searchParams.get("search") || "";
  const status = url.searchParams.get("status") || "";
  const myOnly = url.searchParams.get("my") === "1";

  const where: any = {};
  if (search) {
    where.OR = [
      { receiptNo: { contains: search } },
      { title: { contains: search } },
      { department: { contains: search } },
      { operator: { name: { contains: search } } },
    ];
  }
  if (status) {
    where.status = status;
  }
  if (myOnly) {
    where.operatorId = user.id;
  }

  const receipts = await prisma.receipt.findMany({
    where,
    include: { operator: true, items: { include: { material: true, batch: true } } },
    orderBy: { createdAt: "desc" },
  });

  const materials = await prisma.material.findMany({
    include: {
      batches: { where: { remainingQty: { gt: 0 } }, orderBy: { inboundDate: "desc" } },
      stock: true,
    },
  });

  const statuses = RECEIPT_STATUSES;

  const stats = {
    total: receipts.length,
    draft: receipts.filter((r) => r.status === "DRAFT").length,
    submitted: receipts.filter((r) => r.status === "SUBMITTED").length,
    approved: receipts.filter((r) => r.status === "APPROVED").length,
    completed: receipts.filter((r) => r.status === "COMPLETED").length,
    rejected: receipts.filter((r) => r.status === "REJECTED").length,
  };

  return data({
    user,
    receipts,
    materials,
    statuses,
    stats,
    canApprove: canApproveReceipt(user.role),
    canCreate: canManageReceipt(user.role),
    search,
    status,
    myOnly,
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const user = await requireUser(request);
  if (!canManageReceipt(user.role)) {
    return data({ error: "无权限操作" }, { status: 403 });
  }

  const formData = await request.formData();
  const intent = formData.get("intent") as string;
  const receiptId = formData.get("receiptId") as string;

  if (intent === "create") {
    const title = formData.get("title") as string;
    const department = formData.get("department") as string;
    const machineNo = formData.get("machineNo") as string;
    const purpose = formData.get("purpose") as string;
    const materialId = formData.get("materialId") as string;
    const batchId = formData.get("batchId") as string;
    const requestedQty = parseInt(formData.get("requestedQty") as string);

    if (!title || !department || !materialId || isNaN(requestedQty) || requestedQty <= 0) {
      return data({ error: "请填写完整信息" }, { status: 400 });
    }

    const material = await prisma.material.findUnique({ where: { id: materialId } });
    if (!material) return data({ error: "材料不存在" }, { status: 400 });

    const now = new Date();
    const receiptNo = `R-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${String(Math.floor(Math.random() * 900) + 100)}`;

    const receipt = await prisma.receipt.create({
      data: {
        receiptNo,
        title,
        operatorId: user.id,
        department,
        machineNo,
        purpose,
        status: "DRAFT",
        totalQuantity: requestedQty,
        items: {
          create: {
            materialId,
            batchId: batchId || null,
            requestedQty,
            unitPrice: material.unitPrice,
          },
        },
      },
    });

    return data({ success: true, message: "领料单创建成功", receiptId: receipt.id });
  }

  if (intent === "submit") {
    const receipt = await prisma.receipt.findUnique({ where: { id: receiptId } });
    if (!receipt) return data({ error: "单据不存在" }, { status: 400 });
    if (receipt.status !== "DRAFT") return data({ error: "只能提交草稿状态的单据" }, { status: 400 });

    await prisma.receipt.update({
      where: { id: receiptId },
      data: { status: "SUBMITTED", submitTime: new Date() },
    });
    return data({ success: true, message: "单据已提交" });
  }

  if (intent === "approve") {
    if (!canApproveReceipt(user.role)) {
      return data({ error: "无审批权限" }, { status: 403 });
    }
    await prisma.receipt.update({
      where: { id: receiptId },
      data: { status: "APPROVED", approveTime: new Date() },
    });
    return data({ success: true, message: "单据已批准" });
  }

  if (intent === "reject") {
    if (!canApproveReceipt(user.role)) {
      return data({ error: "无审批权限" }, { status: 403 });
    }
    const reason = formData.get("reason") as string;
    await prisma.receipt.update({
      where: { id: receiptId },
      data: { status: "REJECTED", rejectReason: reason },
    });
    return data({ success: true, message: "单据已拒绝" });
  }

  if (intent === "complete") {
    const receipt = await prisma.receipt.findUnique({
      where: { id: receiptId },
      include: { items: { include: { material: true, batch: true } } },
    });
    if (!receipt) return data({ error: "单据不存在" }, { status: 400 });
    if (receipt.status !== "APPROVED") return data({ error: "只能完成已批准的单据" }, { status: 400 });

    for (const item of receipt.items) {
      const actualQty = item.requestedQty;

      if (item.batchId) {
        const batch = await prisma.batch.findUnique({ where: { id: item.batchId } });
        if (!batch || batch.remainingQty < actualQty) {
          return data({ error: `批次 ${batch?.batchNo || item.batchId} 库存不足` }, { status: 400 });
        }
        const newRemaining = batch.remainingQty - actualQty;
        const material = item.material;
        let newStatus = "IN_STOCK" as "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
        if (newRemaining === 0) newStatus = "OUT_OF_STOCK";
        else if (newRemaining <= material.safetyStock) newStatus = "LOW_STOCK";

        await prisma.batch.update({
          where: { id: item.batchId },
          data: { remainingQty: newRemaining, status: newStatus },
        });

        const stock = await prisma.stock.findUnique({ where: { materialId: item.materialId } });
        if (stock) {
          await prisma.stock.update({
            where: { materialId: item.materialId },
            data: { availableQty: Math.max(0, stock.availableQty - actualQty) },
          });
        }

        await prisma.stockChange.create({
          data: {
            materialId: item.materialId,
            batchId: item.batchId,
            changeType: "OUTBOUND",
            quantity: actualQty,
            beforeQty: stock?.availableQty || 0,
            afterQty: Math.max(0, (stock?.availableQty || 0) - actualQty),
            operatorId: user.id,
            receiptId,
            remark: `领料单 ${receipt.receiptNo} 出库`,
          },
        });

        await prisma.receiptItem.update({
          where: { id: item.id },
          data: { actualQty },
        });
      }
    }

    await prisma.receipt.update({
      where: { id: receiptId },
      data: { status: "COMPLETED", completeTime: new Date() },
    });

    return data({ success: true, message: "单据已完成，库存已扣减" });
  }

  if (intent === "cancel") {
    await prisma.receipt.update({
      where: { id: receiptId },
      data: { status: "CANCELLED" },
    });
    return data({ success: true, message: "单据已取消" });
  }

  return data({ error: "未知操作" }, { status: 400 });
}

export default function ReceiptsPage() {
  const {
    user,
    receipts,
    materials,
    statuses,
    stats,
    canApprove,
    canCreate,
    search,
    status,
    myOnly,
  } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);

  const isSubmitting = navigation.state === "submitting";

  const updateFilter = (key: string, value: string | boolean) => {
    const params = new URLSearchParams(searchParams);
    if (value && value !== "") {
      params.set(key, value === true ? "1" : String(value));
    } else {
      params.delete(key);
    }
    setSearchParams(params);
  };

  return (
    <div className="space-y-6 pb-16 md:pb-0">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">领料单据</h1>
          <p className="text-slate-500 mt-1">领料申请、审批与出库管理</p>
        </div>
        {canCreate && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary"
          >
            <span className="mr-2">+</span>
            新建领料单
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div
          onClick={() => updateFilter("status", "")}
          className={`card p-3 cursor-pointer hover:shadow-md text-center ${!status ? "ring-2 ring-blue-500" : ""}`}
        >
          <div className="text-xl font-bold">{stats.total}</div>
          <div className="text-xs text-slate-500">全部</div>
        </div>
        <div
          onClick={() => updateFilter("status", "SUBMITTED")}
          className={`card p-3 cursor-pointer hover:shadow-md text-center bg-blue-50 ${status === "SUBMITTED" ? "ring-2 ring-blue-500" : ""}`}
        >
          <div className="text-xl font-bold text-blue-700">{stats.submitted}</div>
          <div className="text-xs text-blue-600">待审批</div>
        </div>
        <div
          onClick={() => updateFilter("status", "APPROVED")}
          className={`card p-3 cursor-pointer hover:shadow-md text-center bg-green-50 ${status === "APPROVED" ? "ring-2 ring-green-500" : ""}`}
        >
          <div className="text-xl font-bold text-green-700">{stats.approved}</div>
          <div className="text-xs text-green-600">待出库</div>
        </div>
        <div
          onClick={() => updateFilter("status", "COMPLETED")}
          className={`card p-3 cursor-pointer hover:shadow-md text-center bg-emerald-50 ${status === "COMPLETED" ? "ring-2 ring-emerald-500" : ""}`}
        >
          <div className="text-xl font-bold text-emerald-700">{stats.completed}</div>
          <div className="text-xs text-emerald-600">已完成</div>
        </div>
        <div
          onClick={() => updateFilter("status", "REJECTED")}
          className={`card p-3 cursor-pointer hover:shadow-md text-center bg-red-50 ${status === "REJECTED" ? "ring-2 ring-red-500" : ""}`}
        >
          <div className="text-xl font-bold text-red-700">{stats.rejected}</div>
          <div className="text-xs text-red-600">已拒绝</div>
        </div>
        <div
          onClick={() => updateFilter("my", !myOnly)}
          className={`card p-3 cursor-pointer hover:shadow-md text-center bg-purple-50 ${myOnly ? "ring-2 ring-purple-500" : ""}`}
        >
          <div className="text-xl font-bold text-purple-700">{myOnly ? "✓" : ""}</div>
          <div className="text-xs text-purple-600">我的单据</div>
        </div>
      </div>

      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="搜索单据号/标题/部门/申请人..."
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
                {receiptStatusConfig[s].label}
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

      {receipts.length === 0 ? (
        <Empty title="暂无领料单据" icon="📝" description="可以创建新的领料申请" />
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>单据号</th>
                <th>标题</th>
                <th>部门</th>
                <th className="hidden md:table-cell">申请人</th>
                <th>数量</th>
                <th>状态</th>
                <th className="hidden lg:table-cell">创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {receipts.map((receipt) => (
                <tr key={receipt.id}>
                  <td className="font-mono text-sm">{receipt.receiptNo}</td>
                  <td>
                    <button
                      onClick={() => setSelectedReceipt(receipt)}
                      className="font-medium text-blue-600 hover:underline text-left"
                    >
                      {receipt.title}
                    </button>
                  </td>
                  <td>{receipt.department}</td>
                  <td className="hidden md:table-cell">{receipt.operator.name}</td>
                  <td>{receipt.totalQuantity}</td>
                  <td>
                    <span className={`badge ${receiptStatusConfig[receipt.status].className}`}>
                      {receiptStatusConfig[receipt.status].label}
                    </span>
                  </td>
                  <td className="hidden lg:table-cell text-sm text-slate-500">
                    {formatDateTime(receipt.createdAt)}
                  </td>
                  <td>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => setSelectedReceipt(receipt)}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        详情
                      </button>
                      {receipt.status === "DRAFT" && (
                        <Form method="post" className="inline">
                          <input type="hidden" name="intent" value="submit" />
                          <input type="hidden" name="receiptId" value={receipt.id} />
                          <button type="submit" className="text-blue-600 hover:text-blue-800 text-sm">
                            提交
                          </button>
                        </Form>
                      )}
                      {canApprove && receipt.status === "SUBMITTED" && (
                        <>
                          <Form method="post" className="inline">
                            <input type="hidden" name="intent" value="approve" />
                            <input type="hidden" name="receiptId" value={receipt.id} />
                            <button type="submit" className="text-green-600 hover:text-green-800 text-sm">
                              批准
                            </button>
                          </Form>
                          <button
                            onClick={() => setShowRejectModal(receipt.id)}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            拒绝
                          </button>
                        </>
                      )}
                      {receipt.status === "APPROVED" && (
                        <Form method="post" className="inline">
                          <input type="hidden" name="intent" value="complete" />
                          <input type="hidden" name="receiptId" value={receipt.id} />
                          <button type="submit" className="text-emerald-600 hover:text-emerald-800 text-sm">
                            完成出库
                          </button>
                        </Form>
                      )}
                      {(receipt.status === "DRAFT" || receipt.status === "SUBMITTED") && (
                        <Form method="post" className="inline">
                          <input type="hidden" name="intent" value="cancel" />
                          <input type="hidden" name="receiptId" value={receipt.id} />
                          <button type="submit" className="text-slate-600 hover:text-slate-800 text-sm">
                            取消
                          </button>
                        </Form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreateModal && (
        <CreateReceiptModal
          materials={materials}
          onClose={() => setShowCreateModal(false)}
          isSubmitting={isSubmitting}
          user={user}
        />
      )}

      {selectedReceipt && (
        <ReceiptDetailModal
          receipt={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
          canApprove={canApprove}
        />
      )}

      {showRejectModal && (
        <RejectModal
          receiptId={showRejectModal}
          onClose={() => setShowRejectModal(null)}
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  );
}

function CreateReceiptModal({
  materials,
  onClose,
  isSubmitting,
  user,
}: {
  materials: any[];
  onClose: () => void;
  isSubmitting: boolean;
  user: any;
}) {
  const [selectedMaterial, setSelectedMaterial] = useState<any>(null);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">新建领料单</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              ✕
            </button>
          </div>
        </div>
        <Form method="post" className="p-5 space-y-4">
          <input type="hidden" name="intent" value="create" />
          <div>
            <label className="block text-sm font-medium mb-1">标题 *</label>
            <input name="title" className="input" placeholder="如：模具A-002生产领料" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">部门 *</label>
              <input name="department" className="input" placeholder="如：模具车间" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">机床号</label>
              <input name="machineNo" className="input" placeholder="如：CNC-01" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">用途说明</label>
            <textarea name="purpose" className="input" rows={2} placeholder="如：汽车保险杠模具生产" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">材料 *</label>
              <select
                name="materialId"
                className="input"
                required
                onChange={(e) => {
                  const m = materials.find((m) => m.id === e.target.value);
                  setSelectedMaterial(m);
                }}
              >
                <option value="">请选择材料</option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} - {m.name} (库存: {m.stock?.availableQty || 0} {m.unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">批次（可选）</label>
              <select name="batchId" className="input">
                <option value="">自动分配</option>
                {selectedMaterial?.batches?.map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.batchNo} (剩余: {b.remainingQty})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">申请数量 *</label>
            <input name="requestedQty" type="number" min="1" className="input" required />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              取消
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? "提交中..." : "创建领料单"}
            </button>
          </div>
        </Form>
      </div>
    </div>
  );
}

function ReceiptDetailModal({
  receipt,
  onClose,
  canApprove,
}: {
  receipt: any;
  onClose: () => void;
  canApprove: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">{receipt.receiptNo}</h3>
              <p className="text-sm text-slate-500 mt-0.5">{receipt.title}</p>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              ✕
            </button>
          </div>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <span className={`badge ${receiptStatusConfig[receipt.status].className}`}>
              {receiptStatusConfig[receipt.status].label}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">申请人</div>
              <div className="font-medium">{receipt.operator.name}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">部门</div>
              <div>{receipt.department}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">机床</div>
              <div>{receipt.machineNo || "-"}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">总数量</div>
              <div className="font-medium">{receipt.totalQuantity}</div>
            </div>
          </div>

          {receipt.purpose && (
            <div className="bg-slate-50 rounded-lg p-3 text-sm">
              <div className="text-xs text-slate-500 mb-1">用途</div>
              <div>{receipt.purpose}</div>
            </div>
          )}

          {receipt.rejectReason && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
              <div className="font-medium">拒绝原因</div>
              <div className="mt-1">{receipt.rejectReason}</div>
            </div>
          )}

          <div>
            <h4 className="font-medium mb-2">领料明细</h4>
            <div className="table-container">
              <table className="table text-sm">
                <thead>
                  <tr>
                    <th>材料</th>
                    <th>批次</th>
                    <th>申请数量</th>
                    <th>实际数量</th>
                    <th>单价</th>
                  </tr>
                </thead>
                <tbody>
                  {receipt.items.map((item: any) => (
                    <tr key={item.id}>
                      <td>
                        <div>{item.material.name}</div>
                        <div className="text-xs text-slate-500">{item.material.code}</div>
                      </td>
                      <td className="font-mono">{item.batch?.batchNo || "-"}</td>
                      <td>{item.requestedQty} {item.material.unit}</td>
                      <td>{item.actualQty !== null ? `${item.actualQty} ${item.material.unit}` : "-"}</td>
                      <td>{formatCurrency(item.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-sm pt-2 border-t border-slate-100">
            {receipt.submitTime && (
              <div>
                <div className="text-xs text-slate-500">提交时间</div>
                <div>{formatDateTime(receipt.submitTime)}</div>
              </div>
            )}
            {receipt.approveTime && (
              <div>
                <div className="text-xs text-slate-500">批准时间</div>
                <div>{formatDateTime(receipt.approveTime)}</div>
              </div>
            )}
            {receipt.completeTime && (
              <div>
                <div className="text-xs text-slate-500">完成时间</div>
                <div>{formatDateTime(receipt.completeTime)}</div>
              </div>
            )}
          </div>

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

function RejectModal({
  receiptId,
  onClose,
  isSubmitting,
}: {
  receiptId: string;
  onClose: () => void;
  isSubmitting: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="p-5 border-b border-slate-200">
          <h3 className="text-lg font-semibold">拒绝领料单</h3>
        </div>
        <Form method="post" className="p-5 space-y-4">
          <input type="hidden" name="intent" value="reject" />
          <input type="hidden" name="receiptId" value={receiptId} />
          <div>
            <label className="block text-sm font-medium mb-1">拒绝原因 *</label>
            <textarea
              name="reason"
              className="input"
              rows={3}
              required
              placeholder="请说明拒绝原因..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="btn-secondary">
              取消
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-danger">
              {isSubmitting ? "提交中..." : "确认拒绝"}
            </button>
          </div>
        </Form>
      </div>
    </div>
  );
}
