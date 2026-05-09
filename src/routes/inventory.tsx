import { createSignal, createMemo, onMount } from "solid-js";
import Layout from "~/components/Layout";
import { AppProvider, useAppStore } from "~/lib/store";
import { getStatusBadgeClass, getStatusLabel, formatDate, formatNumber, canEdit, canDelete, generateId } from "~/lib/utils";
import LoadingState from "~/components/LoadingState";
import EmptyState from "~/components/EmptyState";
import Modal from "~/components/Modal";
import type { MockBatch } from "~/lib/mockData";

function InventoryPage() {
  const store = useAppStore();
  const [loading, setLoading] = createSignal(true);
  const [searchTerm, setSearchTerm] = createSignal("");
  const [statusFilter, setStatusFilter] = createSignal<string[]>([]);
  const [categoryFilter, setCategoryFilter] = createSignal<string[]>([]);
  const [selectedBatch, setSelectedBatch] = createSignal<MockBatch | null>(null);
  const [showAddModal, setShowAddModal] = createSignal(false);
  const [showEditModal, setShowEditModal] = createSignal(false);
  const [formData, setFormData] = createSignal({
    reagentId: "",
    batchNumber: "",
    quantity: 0,
    productionDate: "",
    expiryDate: "",
    location: "",
    status: "AVAILABLE"
  });
  const [formErrors, setFormErrors] = createSignal<Record<string, string>>({});

  onMount(() => {
    setTimeout(() => setLoading(false), 300);
  });

  const categories = createMemo(() => {
    const cats = new Set<string>();
    store.reagents().forEach(r => cats.add(r.category));
    return Array.from(cats);
  });

  const statusOptions = ["AVAILABLE", "LOW_STOCK", "EXPIRED", "DEPLETED", "RESERVED"];

  const filteredBatches = createMemo(() => {
    return store.batches().filter(batch => {
      const reagent = store.reagents().find(r => r.id === batch.reagentId);
      const matchesSearch = !searchTerm() ||
        batch.reagentName.toLowerCase().includes(searchTerm().toLowerCase()) ||
        batch.batchNumber.toLowerCase().includes(searchTerm().toLowerCase());
      const matchesStatus = statusFilter().length === 0 || statusFilter().includes(batch.status);
      const matchesCategory = categoryFilter().length === 0 ||
        (reagent && categoryFilter().includes(reagent.category));
      return matchesSearch && matchesStatus && matchesCategory;
    });
  });

  const toggleStatusFilter = (status: string) => {
    const current = [...statusFilter()];
    const idx = current.indexOf(status);
    if (idx > -1) current.splice(idx, 1);
    else current.push(status);
    setStatusFilter(current);
  };

  const toggleCategoryFilter = (cat: string) => {
    const current = [...categoryFilter()];
    const idx = current.indexOf(cat);
    if (idx > -1) current.splice(idx, 1);
    else current.push(cat);
    setCategoryFilter(current);
  };

  const clearFilters = () => {
    setStatusFilter([]);
    setCategoryFilter([]);
    setSearchTerm("");
    store.clearSelection();
  };

  const handleRowClick = (batch: MockBatch) => {
    setSelectedBatch(batch);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData().reagentId) errors.reagentId = "请选择试剂耗材";
    if (!formData().batchNumber) errors.batchNumber = "请输入批次号";
    if (formData().quantity <= 0) errors.quantity = "数量必须大于0";
    if (formData().expiryDate && formData().productionDate && formData().expiryDate < formData().productionDate) {
      errors.expiryDate = "有效期不能早于生产日期";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddBatch = () => {
    if (!validateForm()) return;

    const reagent = store.reagents().find(r => r.id === formData().reagentId);
    if (!reagent) return;

    const newBatch: MockBatch = {
      id: generateId(),
      reagentId: formData().reagentId,
      batchNumber: formData().batchNumber,
      quantity: formData().quantity,
      status: formData().quantity <= reagent.minThreshold ? "LOW_STOCK" : "AVAILABLE",
      productionDate: formData().productionDate || null,
      expiryDate: formData().expiryDate || null,
      receivedDate: new Date().toISOString(),
      location: formData().location || null,
      createdBy: store.currentUser()?.id || null,
      reagentName: reagent.name
    };

    store.setBatches([...store.batches(), newBatch]);
    store.addNotification("success", `批次 ${newBatch.batchNumber} 添加成功`);
    setShowAddModal(false);
    resetForm();
  };

  const handleEditBatch = () => {
    if (!validateForm() || !selectedBatch()) return;

    const updated = store.batches().map(b => {
      if (b.id === selectedBatch()!.id) {
        const reagent = store.reagents().find(r => r.id === formData().reagentId);
        return {
          ...b,
          ...formData(),
          productionDate: formData().productionDate || null,
          expiryDate: formData().expiryDate || null,
          location: formData().location || null,
          reagentName: reagent?.name || b.reagentName,
          status: reagent && formData().quantity <= reagent.minThreshold ? "LOW_STOCK" : formData().quantity === 0 ? "DEPLETED" : formData().status
        };
      }
      return b;
    });

    store.setBatches(updated);
    store.addNotification("success", "批次信息更新成功");
    setShowEditModal(false);
    setSelectedBatch(null);
    resetForm();
  };

  const handleDeleteBatch = (batch: MockBatch) => {
    if (!confirm(`确定要删除批次 ${batch.batchNumber} 吗？此操作不可恢复。`)) return;
    store.setBatches(store.batches().filter(b => b.id !== batch.id));
    store.addNotification("success", "批次已删除");
    setSelectedBatch(null);
  };

  const handleBatchUpdateStatus = (newStatus: string) => {
    if (!selectedBatch()) return;
    const updated = store.batches().map(b =>
      b.id === selectedBatch()!.id ? { ...b, status: newStatus as any } : b
    );
    store.setBatches(updated);
    store.addNotification("success", "状态已更新");
  };

  const handleBulkUpdateStatus = (newStatus: string) => {
    if (store.selectedBatches().size === 0) {
      store.addNotification("warning", "请先选择要操作的批次");
      return;
    }
    const updated = store.batches().map(b =>
      store.selectedBatches().has(b.id) ? { ...b, status: newStatus as any } : b
    );
    store.setBatches(updated);
    store.addNotification("success", `已更新 ${store.selectedBatches().size} 个批次的状态`);
    store.clearSelection();
  };

  const resetForm = () => {
    setFormData({
      reagentId: "",
      batchNumber: "",
      quantity: 0,
      productionDate: "",
      expiryDate: "",
      location: "",
      status: "AVAILABLE"
    });
    setFormErrors({});
  };

  const openEditModal = (batch: MockBatch) => {
    setFormData({
      reagentId: batch.reagentId,
      batchNumber: batch.batchNumber,
      quantity: batch.quantity,
      productionDate: batch.productionDate || "",
      expiryDate: batch.expiryDate || "",
      location: batch.location || "",
      status: batch.status
    });
    setShowEditModal(true);
  };

  const currentRole = () => store.currentUser()?.role || "EXECUTOR";

  if (loading()) return <LoadingState />;

  return (
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">库存管理</h1>
          <p class="text-gray-500 mt-1">库存录入与批次状态管理</p>
        </div>
        {canEdit(currentRole()) && (
          <button class="btn btn-primary" onClick={() => setShowAddModal(true)}>
            ➕ 新增库存批次
          </button>
        )}
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex flex-col lg:flex-row gap-4">
            <div class="flex-1">
              <div class="input-group mb-0">
                <input
                  type="text"
                  placeholder="搜索试剂名称或批次号..."
                  value={searchTerm()}
                  onInput={e => setSearchTerm((e.target as HTMLInputElement).value)}
                />
              </div>
            </div>
            <div class="flex gap-2">
              {(store.selectedBatches().size > 0) && (
                <>
                  <span class="text-sm text-gray-500 self-center">
                    已选 {store.selectedBatches().size} 项
                  </span>
                  <select
                    class="btn btn-secondary"
                    onInput={e => {
                      const val = (e.target as HTMLSelectElement).value;
                      if (val) handleBulkUpdateStatus(val);
                      (e.target as HTMLSelectElement).value = "";
                    }}
                  >
                    <option value="">批量操作</option>
                    <option value="AVAILABLE">标记为可用</option>
                    <option value="RESERVED">标记为预留</option>
                    <option value="DEPLETED">标记为耗尽</option>
                  </select>
                  <button class="btn btn-secondary" onClick={store.clearSelection}>
                    取消选择
                  </button>
                </>
              )}
              {(statusFilter().length > 0 || categoryFilter().length > 0) && (
                <button class="btn btn-secondary" onClick={clearFilters}>
                  清除筛选
                </button>
              )}
            </div>
          </div>

          <div class="mt-4 space-y-3">
            <div>
              <div class="text-xs font-medium text-gray-600 mb-2">按状态筛选</div>
              <div class="checkbox-group">
                {statusOptions.map(status => (
                  <label key={status}>
                    <input
                      type="checkbox"
                      checked={statusFilter().includes(status)}
                      onChange={() => toggleStatusFilter(status)}
                    />
                    <span class={`badge ${getStatusBadgeClass(status)}`}>{getStatusLabel(status)}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <div class="text-xs font-medium text-gray-600 mb-2">按类别筛选</div>
              <div class="checkbox-group">
                {categories().map(cat => (
                  <label key={cat}>
                    <input
                      type="checkbox"
                      checked={categoryFilter().includes(cat)}
                      onChange={() => toggleCategoryFilter(cat)}
                    />
                    <span>{cat}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header flex items-center justify-between">
          <span>批次列表</span>
          <span class="text-xs text-gray-500">共 {filteredBatches().length} 条记录</span>
        </div>
        <div class="table-container">
          {filteredBatches().length === 0 ? (
            <EmptyState
              title="没有匹配的批次"
              subtitle="尝试调整筛选条件或添加新批次"
              action={canEdit(currentRole()) ? () => setShowAddModal(true) : undefined}
              actionLabel="添加新批次"
            />
          ) : (
            <table>
              <thead>
                <tr>
                  <th class="w-12">
                    <input
                      type="checkbox"
                      checked={filteredBatches().length > 0 && filteredBatches().every(b => store.selectedBatches().has(b.id))}
                      onChange={() => store.selectAllBatches(filteredBatches().map(b => b.id))}
                    />
                  </th>
                  <th>试剂耗材</th>
                  <th>批次号</th>
                  <th>库存数量</th>
                  <th>状态</th>
                  <th>有效期</th>
                  <th>库位</th>
                  <th class="text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredBatches().map(batch => {
                  const reagent = store.reagents().find(r => r.id === batch.reagentId);
                  const isLow = reagent && batch.quantity <= reagent.minThreshold;
                  return (
                    <tr
                      onClick={() => handleRowClick(batch)}
                      class={`cursor-pointer ${selectedBatch()?.id === batch.id ? "bg-blue-50" : ""} ${isLow ? "bg-yellow-50" : ""}`}
                    >
                      <td onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={store.selectedBatches().has(batch.id)}
                          onChange={() => store.toggleBatchSelection(batch.id)}
                        />
                      </td>
                      <td>
                        <div class="font-medium">{batch.reagentName}</div>
                        <div class="text-xs text-gray-500">{reagent?.category}</div>
                      </td>
                      <td>{batch.batchNumber}</td>
                      <td>
                        <span class={isLow ? "text-red-600 font-medium" : ""}>
                          {formatNumber(batch.quantity)} {reagent?.unit}
                        </span>
                        {reagent && (
                          <div class="text-xs text-gray-400">
                            阈值: {reagent.minThreshold} - {reagent.maxThreshold}
                          </div>
                        )}
                      </td>
                      <td>
                        <span class={`badge ${getStatusBadgeClass(batch.status)}`}>
                          {getStatusLabel(batch.status)}
                        </span>
                      </td>
                      <td>{formatDate(batch.expiryDate)}</td>
                      <td>{batch.location || "-"}</td>
                      <td class="text-right" onClick={e => e.stopPropagation()}>
                        <div class="flex gap-1 justify-end">
                          <button
                            class="btn btn-secondary btn-sm"
                            onClick={() => handleRowClick(batch)}
                          >
                            查看
                          </button>
                          {canEdit(currentRole()) && (
                            <button
                              class="btn btn-secondary btn-sm"
                              onClick={() => openEditModal(batch)}
                            >
                              编辑
                            </button>
                          )}
                          {canDelete(currentRole()) && (
                            <button
                              class="btn btn-danger btn-sm"
                              onClick={() => handleDeleteBatch(batch)}
                            >
                              删除
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedBatch() && (
        <div class="card">
          <div class="card-header flex items-center justify-between">
            <span>批次详情 - {selectedBatch()!.batchNumber}</span>
            <button
              class="text-gray-400 hover:text-gray-600"
              onClick={() => setSelectedBatch(null)}
            >
              ✕
            </button>
          </div>
          <div class="card-body">
            <div class="grid-2">
              <div>
                <h4 class="font-semibold mb-2">基本信息</h4>
                <div class="space-y-2 text-sm">
                  <div class="flex justify-between">
                    <span class="text-gray-500">试剂耗材:</span>
                    <span class="font-medium">{selectedBatch()!.reagentName}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">批次号:</span>
                    <span>{selectedBatch()!.batchNumber}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">当前数量:</span>
                    <span>{formatNumber(selectedBatch()!.quantity)}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">状态:</span>
                    <span class={`badge ${getStatusBadgeClass(selectedBatch()!.status)}`}>
                      {getStatusLabel(selectedBatch()!.status)}
                    </span>
                  </div>
                </div>
              </div>
              <div>
                <h4 class="font-semibold mb-2">日期与位置</h4>
                <div class="space-y-2 text-sm">
                  <div class="flex justify-between">
                    <span class="text-gray-500">生产日期:</span>
                    <span>{formatDate(selectedBatch()!.productionDate)}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">有效期:</span>
                    <span>{formatDate(selectedBatch()!.expiryDate)}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">入库日期:</span>
                    <span>{formatDate(selectedBatch()!.receivedDate)}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-gray-500">存放位置:</span>
                    <span>{selectedBatch()!.location || "-"}</span>
                  </div>
                </div>
              </div>
            </div>
            {canEdit(currentRole()) && (
              <div class="mt-4 pt-4 border-t border-gray-200">
                <div class="text-xs font-medium text-gray-600 mb-2">快捷状态更新</div>
                <div class="flex flex-wrap gap-2">
                  <button class="btn btn-secondary btn-sm" onClick={() => handleBatchUpdateStatus("AVAILABLE")}>标记可用</button>
                  <button class="btn btn-secondary btn-sm" onClick={() => handleBatchUpdateStatus("RESERVED")}>标记预留</button>
                  <button class="btn btn-secondary btn-sm" onClick={() => handleBatchUpdateStatus("DEPLETED")}>标记耗尽</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <Modal
        open={showAddModal()}
        title="新增库存批次"
        onClose={() => { setShowAddModal(false); resetForm(); }}
        footer={
          <div class="flex gap-2">
            <button class="btn btn-secondary" onClick={() => { setShowAddModal(false); resetForm(); }}>取消</button>
            <button class="btn btn-primary" onClick={handleAddBatch}>保存</button>
          </div>
        }
      >
        <div class="space-y-4">
          <div class="input-group">
            <label>试剂耗材 <span class="text-red-500">*</span></label>
            <select
              value={formData().reagentId}
              onInput={e => setFormData({ ...formData(), reagentId: (e.target as HTMLSelectElement).value })}
            >
              <option value="">请选择...</option>
              {store.reagents().map(r => (
                <option value={r.id}>{r.name} ({r.category})</option>
              ))}
            </select>
            {formErrors().reagentId && <div class="error">{formErrors().reagentId}</div>}
          </div>
          <div class="input-group">
            <label>批次号 <span class="text-red-500">*</span></label>
            <input
              type="text"
              value={formData().batchNumber}
              onInput={e => setFormData({ ...formData(), batchNumber: (e.target as HTMLInputElement).value })}
              placeholder="如: B2024001"
            />
            {formErrors().batchNumber && <div class="error">{formErrors().batchNumber}</div>}
          </div>
          <div class="input-group">
            <label>入库数量 <span class="text-red-500">*</span></label>
            <input
              type="number"
              min="1"
              value={formData().quantity || ""}
              onInput={e => setFormData({ ...formData(), quantity: parseInt((e.target as HTMLInputElement).value) || 0 })}
            />
            {formErrors().quantity && <div class="error">{formErrors().quantity}</div>}
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="input-group">
              <label>生产日期</label>
              <input
                type="date"
                value={formData().productionDate}
                onInput={e => setFormData({ ...formData(), productionDate: (e.target as HTMLInputElement).value })}
              />
            </div>
            <div class="input-group">
              <label>有效期</label>
              <input
                type="date"
                value={formData().expiryDate}
                onInput={e => setFormData({ ...formData(), expiryDate: (e.target as HTMLInputElement).value })}
              />
              {formErrors().expiryDate && <div class="error">{formErrors().expiryDate}</div>}
            </div>
          </div>
          <div class="input-group">
            <label>存放位置</label>
            <input
              type="text"
              value={formData().location}
              onInput={e => setFormData({ ...formData(), location: (e.target as HTMLInputElement).value })}
              placeholder="如: A-1-01"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={showEditModal()}
        title="编辑批次信息"
        onClose={() => { setShowEditModal(false); resetForm(); }}
        footer={
          <div class="flex gap-2">
            <button class="btn btn-secondary" onClick={() => { setShowEditModal(false); resetForm(); }}>取消</button>
            <button class="btn btn-primary" onClick={handleEditBatch}>保存</button>
          </div>
        }
      >
        <div class="space-y-4">
          <div class="input-group">
            <label>试剂耗材 <span class="text-red-500">*</span></label>
            <select
              value={formData().reagentId}
              onInput={e => setFormData({ ...formData(), reagentId: (e.target as HTMLSelectElement).value })}
            >
              {store.reagents().map(r => (
                <option value={r.id}>{r.name} ({r.category})</option>
              ))}
            </select>
          </div>
          <div class="input-group">
            <label>批次号 <span class="text-red-500">*</span></label>
            <input
              type="text"
              value={formData().batchNumber}
              onInput={e => setFormData({ ...formData(), batchNumber: (e.target as HTMLInputElement).value })}
            />
          </div>
          <div class="input-group">
            <label>当前数量 <span class="text-red-500">*</span></label>
            <input
              type="number"
              min="0"
              value={formData().quantity}
              onInput={e => setFormData({ ...formData(), quantity: parseInt((e.target as HTMLInputElement).value) || 0 })}
            />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="input-group">
              <label>生产日期</label>
              <input
                type="date"
                value={formData().productionDate}
                onInput={e => setFormData({ ...formData(), productionDate: (e.target as HTMLInputElement).value })}
              />
            </div>
            <div class="input-group">
              <label>有效期</label>
              <input
                type="date"
                value={formData().expiryDate}
                onInput={e => setFormData({ ...formData(), expiryDate: (e.target as HTMLInputElement).value })}
              />
            </div>
          </div>
          <div class="input-group">
            <label>存放位置</label>
            <input
              type="text"
              value={formData().location}
              onInput={e => setFormData({ ...formData(), location: (e.target as HTMLInputElement).value })}
            />
          </div>
          <div class="input-group">
            <label>状态</label>
            <select
              value={formData().status}
              onInput={e => setFormData({ ...formData(), status: (e.target as HTMLSelectElement).value })}
            >
              {statusOptions.map(s => (
                <option value={s}>{getStatusLabel(s)}</option>
              ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function Inventory() {
  return (
    <AppProvider>
      <Layout>
        <InventoryPage />
      </Layout>
    </AppProvider>
  );
}
