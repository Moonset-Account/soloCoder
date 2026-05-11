import { useState } from "react";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { data, Form, useLoaderData, useSearchParams, useActionData, useNavigation } from "react-router";
import prisma from "~/lib/prisma";
import { requireUser, canManageInbound } from "~/lib/auth.server";
import { Empty } from "~/components/State";
import {
  materialCategoryConfig,
  formatCurrency,
  formatNumber,
  MATERIAL_CATEGORIES,
  batchStatusConfig,
} from "~/lib/config";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);
  const search = url.searchParams.get("search") || "";
  const category = url.searchParams.get("category") || "";
  const statusFilter = url.searchParams.get("status") || "";

  const where: any = {};
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { code: { contains: search } },
    ];
  }
  if (category) {
    where.category = category;
  }

  const materials = await prisma.material.findMany({
    where,
    include: {
      batches: {
        orderBy: { inboundDate: "desc" },
      },
      stock: true,
    },
    orderBy: { updatedAt: "desc" },
  });

  const categories = MATERIAL_CATEGORIES;

  let filteredMaterials = materials;
  if (statusFilter === "low") {
    filteredMaterials = materials.filter(
      (m) => m.stock?.availableQty !== undefined && m.stock.availableQty <= m.safetyStock
    );
  } else if (statusFilter === "out") {
    filteredMaterials = materials.filter(
      (m) => !m.stock || m.stock.availableQty === 0
    );
  }

  const alternatives = await prisma.material.findMany({
    select: { id: true, name: true, code: true },
  });

  return data({
    user,
    materials: filteredMaterials,
    categories,
    alternatives,
    canManage: canManageInbound(user.role),
    search,
    category,
    statusFilter,
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const user = await requireUser(request);
  if (!canManageInbound(user.role)) {
    return data({ error: "无权限操作" }, { status: 403 });
  }

  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "create") {
    const code = formData.get("code") as string;
    const name = formData.get("name") as string;
    const category = formData.get("category") as string;
    const unit = formData.get("unit") as string;
    const unitPrice = parseFloat(formData.get("unitPrice") as string);
    const safetyStock = parseInt(formData.get("safetyStock") as string) || 0;
    const maxStock = parseInt(formData.get("maxStock") as string) || 0;
    const description = formData.get("description") as string;

    if (!code || !name || !category || !unit || isNaN(unitPrice)) {
      return data({ error: "请填写完整信息" }, { status: 400 });
    }

    const existing = await prisma.material.findUnique({ where: { code } });
    if (existing) {
      return data({ error: "材料编号已存在" }, { status: 400 });
    }

    const material = await prisma.material.create({
      data: {
        code,
        name,
        category,
        unit,
        unitPrice,
        safetyStock,
        maxStock,
        description,
      },
    });

    await prisma.stock.create({
      data: {
        materialId: material.id,
        totalQty: 0,
        availableQty: 0,
        reservedQty: 0,
      },
    });

    return data({ success: true, message: "材料创建成功" });
  }

  if (intent === "updateThreshold") {
    const materialId = formData.get("materialId") as string;
    const safetyStock = parseInt(formData.get("safetyStock") as string) || 0;
    const maxStock = parseInt(formData.get("maxStock") as string) || 0;

    await prisma.material.update({
      where: { id: materialId },
      data: { safetyStock, maxStock },
    });

    return data({ success: true, message: "阈值更新成功" });
  }

  return data({ error: "未知操作" }, { status: 400 });
}

export default function InventoryPage() {
  const {
    user,
    materials,
    categories,
    canManage,
    search,
    category,
    statusFilter,
  } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<any>(null);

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

  return (
    <div className="space-y-6 pb-16 md:pb-0">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">库存管理</h1>
          <p className="text-slate-500 mt-1">材料信息管理与库存盘点</p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary"
          >
            <span className="mr-2">+</span>
            新增材料
          </button>
        )}
      </div>

      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="搜索材料名称/编号..."
            className="input"
            value={search}
            onChange={(e) => updateFilter("search", e.target.value)}
          />
          <select
            className="input"
            value={category}
            onChange={(e) => updateFilter("category", e.target.value)}
          >
            <option value="">全部类别</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {materialCategoryConfig[c as string].label}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={statusFilter}
            onChange={(e) => updateFilter("status", e.target.value)}
          >
            <option value="">全部状态</option>
            <option value="low">库存不足</option>
            <option value="out">已缺货</option>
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

      {materials.length === 0 ? (
        <Empty title="未找到符合条件的材料" icon="📦" description="尝试调整筛选条件" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {materials.map((material) => {
            const stockQty = material.stock?.availableQty || 0;
            const isLow = stockQty <= material.safetyStock;
            const isOut = stockQty === 0;

            let statusColor = "border-green-200 bg-green-50";
            if (isOut) statusColor = "border-red-200 bg-red-50";
            else if (isLow) statusColor = "border-yellow-200 bg-yellow-50";

            return (
              <div
                key={material.id}
                className={`card p-4 border-l-4 cursor-pointer hover:shadow-md transition-shadow ${statusColor}`}
                onClick={() => setSelectedMaterial(material)}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-medium text-slate-900">{material.name}</div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">
                      {material.code}
                    </div>
                  </div>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isOut
                        ? "bg-red-500"
                        : isLow
                        ? "bg-yellow-500"
                        : "bg-green-500"
                    }`}
                  />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-slate-500">库存</span>
                    <div className={`font-semibold ${isOut ? "text-red-600" : isLow ? "text-yellow-600" : "text-green-600"}`}>
                      {formatNumber(stockQty)} {material.unit}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">单价</span>
                    <div className="font-semibold text-slate-900">
                      {formatCurrency(material.unitPrice)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className={`badge ${
                    isOut
                      ? "bg-red-100 text-red-800"
                      : isLow
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-green-100 text-green-800"
                  }`}>
                    {isOut ? "已缺货" : isLow ? "库存不足" : "库存正常"}
                  </span>
                  <span className="text-slate-400">
                    安全线: {material.safetyStock} {material.unit}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreateModal && (
        <CreateMaterialModal
          categories={categories}
          onClose={() => setShowCreateModal(false)}
          isSubmitting={isSubmitting}
        />
      )}

      {selectedMaterial && (
        <MaterialDetailModal
          material={selectedMaterial}
          onClose={() => setSelectedMaterial(null)}
          canManage={canManage}
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  );
}

function CreateMaterialModal({
  categories,
  onClose,
  isSubmitting,
}: {
  categories: string[];
  onClose: () => void;
  isSubmitting: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">新增材料</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              ✕
            </button>
          </div>
        </div>
        <Form method="post" className="p-5 space-y-4">
          <input type="hidden" name="intent" value="create" />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">材料编号 *</label>
              <input name="code" className="input" placeholder="如：MAT-009" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">类别 *</label>
              <select name="category" className="input" required>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {materialCategoryConfig[c as string].label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">材料名称 *</label>
            <input name="name" className="input" placeholder="如：304不锈钢板" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">计量单位 *</label>
              <input name="unit" className="input" placeholder="如：kg、件、桶" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">单价 (¥) *</label>
              <input name="unitPrice" type="number" step="0.01" min="0" className="input" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">安全库存</label>
              <input name="safetyStock" type="number" min="0" className="input" defaultValue="0" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">最大库存</label>
              <input name="maxStock" type="number" min="0" className="input" defaultValue="0" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">描述</label>
            <textarea name="description" className="input" rows={2} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              取消
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? "提交中..." : "创建材料"}
            </button>
          </div>
        </Form>
      </div>
    </div>
  );
}

function MaterialDetailModal({
  material,
  onClose,
  canManage,
  isSubmitting,
}: {
  material: any;
  onClose: () => void;
  canManage: boolean;
  isSubmitting: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">材料详情</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              ✕
            </button>
          </div>
        </div>
        <div className="p-5 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-slate-500">材料编号</div>
              <div className="font-mono font-medium">{material.code}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">类别</div>
              <div>{materialCategoryConfig[material.category as string].label}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">单位</div>
              <div>{material.unit}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">单价</div>
              <div className="font-medium">{formatCurrency(material.unitPrice)}</div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-lg p-4">
            <h4 className="font-medium mb-3">库存状况</h4>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {material.stock?.availableQty || 0}
                </div>
                <div className="text-xs text-slate-500">可用库存</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">
                  {material.safetyStock}
                </div>
                <div className="text-xs text-slate-500">安全库存</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-slate-600">
                  {material.maxStock}
                </div>
                <div className="text-xs text-slate-500">最大库存</div>
              </div>
            </div>
          </div>

          {canManage && (
            <Form method="post" className="bg-blue-50 rounded-lg p-4">
              <input type="hidden" name="intent" value="updateThreshold" />
              <input type="hidden" name="materialId" value={material.id} />
              <h4 className="font-medium mb-3">调整阈值</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm mb-1">安全库存</label>
                  <input
                    name="safetyStock"
                    type="number"
                    min="0"
                    className="input"
                    defaultValue={material.safetyStock}
                  />
                </div>
                <div>
                  <label className="block text-sm mb-1">最大库存</label>
                  <input
                    name="maxStock"
                    type="number"
                    min="0"
                    className="input"
                    defaultValue={material.maxStock}
                  />
                </div>
              </div>
              <div className="mt-3 flex justify-end">
                <button type="submit" disabled={isSubmitting} className="btn-primary text-sm">
                  更新阈值
                </button>
              </div>
            </Form>
          )}

          <div>
            <h4 className="font-medium mb-3">批次列表 ({material.batches.length})</h4>
            {material.batches.length === 0 ? (
              <div className="text-center py-8 text-slate-500">暂无批次</div>
            ) : (
              <div className="space-y-2">
                {material.batches.slice(0, 5).map((batch: any) => (
                  <div
                    key={batch.id}
                    className={`p-3 rounded-lg border ${
                      batch.status === "OUT_OF_STOCK"
                        ? "border-red-200 bg-red-50"
                        : batch.status === "LOW_STOCK"
                        ? "border-yellow-200 bg-yellow-50"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm">{batch.batchNo}</span>
                      <span className={`badge ${batchStatusConfig[batch.status].className}`}>
                        {batchStatusConfig[batch.status].label}
                      </span>
                    </div>
                    <div className="text-sm text-slate-500 mt-1">
                      剩余 {batch.remainingQty} {material.unit} / 入库 {batch.quantity} {material.unit}
                      {batch.location && ` · ${batch.location}`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
