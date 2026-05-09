import { createSignal, createMemo, onMount } from "solid-js";
import Layout from "~/components/Layout";
import { AppProvider, useAppStore } from "~/lib/store";
import { costStats, stockSummary } from "~/lib/mockData";
import { getStatusBadgeClass, getStatusLabel, formatDate, formatCurrency, canEdit } from "~/lib/utils";
import LoadingState from "~/components/LoadingState";

type TabType = "alerts" | "cost" | "suggestions";

function DashboardPage() {
  const store = useAppStore();
  const [loading, setLoading] = createSignal(true);
  const [activeTab, setActiveTab] = createSignal<TabType>("alerts");
  const [selectedCategory, setSelectedCategory] = createSignal<string | null>(null);

  onMount(() => {
    setTimeout(() => setLoading(false), 500);
  });

  const unreadAlertsCount = createMemo(() =>
    store.alerts().filter(a => !a.isRead).length
  );

  const criticalAlerts = createMemo(() =>
    store.alerts().filter(a => a.level === "CRITICAL")
  );

  const handleMarkRead = (alertId: string) => {
    store.setAlerts(
      store.alerts().map(a => a.id === alertId ? { ...a, isRead: true } : a)
    );
    store.addNotification("success", "标记为已读");
  };

  const handleMarkAllRead = () => {
    store.setAlerts(store.alerts().map(a => ({ ...a, isRead: true })));
    store.addNotification("success", "全部标记为已读");
  };

  const handleResolve = (alertId: string) => {
    store.setAlerts(
      store.alerts().map(a => a.id === alertId ? { ...a, resolvedAt: new Date().toISOString(), isRead: true } : a)
    );
    store.addNotification("success", "预警已处理");
  };

  const handleApplySuggestion = (suggestion: any) => {
    store.addNotification("success", `已生成 ${suggestion.reagentName} 补货计划 (建议补货 ${suggestion.suggestedQuantity})`);
  };

  const getLevelBadge = (level: string) => {
    switch (level) {
      case "CRITICAL": return "badge badge-expired";
      case "WARNING": return "badge badge-low-stock";
      default: return "badge badge-available";
    }
  };

  const getLevelLabel = (level: string) => {
    switch (level) {
      case "CRITICAL": return "严重";
      case "WARNING": return "警告";
      default: return "信息";
    }
  };

  const filteredCostData = createMemo(() => {
    if (!selectedCategory()) return costStats.costByCategory;
    return costStats.costByCategory.filter(c => c.category === selectedCategory());
  });

  if (loading()) return <LoadingState />;

  return (
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">预警分析与成本运营</h1>
          <p class="text-gray-500 mt-1">实时预警追踪 · 成本分析 · 智能补货建议</p>
        </div>
        {unreadAlertsCount() > 0 && (
          <div class="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg">
            <span class="text-red-600 font-medium">🔔 {unreadAlertsCount()} 条未读预警</span>
            <button
              class="text-sm text-red-600 hover:text-red-800"
              onClick={handleMarkAllRead}
            >
              全部已读
            </button>
          </div>
        )}
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value text-red-600">{criticalAlerts().length}</div>
          <div class="stat-label">严重预警</div>
          <div class="stat-change negative">需要立即处理</div>
        </div>
        <div class="stat-card">
          <div class="stat-value text-yellow-600">{unreadAlertsCount()}</div>
          <div class="stat-label">未读预警</div>
          <div class="stat-change negative">待处理</div>
        </div>
        <div class="stat-card">
          <div class="stat-value text-green-600">{formatCurrency(costStats.monthlyUsage)}</div>
          <div class="stat-label">本月消耗</div>
          <div class="stat-change positive">上月同比 +5.2%</div>
        </div>
        <div class="stat-card">
          <div class="stat-value text-blue-600">{costStats.replenishmentSuggestions.length}</div>
          <div class="stat-label">补货建议</div>
          <div class="stat-change positive">智能生成</div>
        </div>
      </div>

      <div class="card">
        <div class="tabs">
          <button
            class={`tab ${activeTab() === "alerts" ? "active" : ""}`}
            onClick={() => setActiveTab("alerts")}
          >
            🚨 预警中心
            {unreadAlertsCount() > 0 && (
              <span class="ml-2 px-2 py-0.5 bg-red-100 text-red-600 rounded-full text-xs">
                {unreadAlertsCount()}
              </span>
            )}
          </button>
          <button
            class={`tab ${activeTab() === "cost" ? "active" : ""}`}
            onClick={() => setActiveTab("cost")}
          >
            💰 成本分析
          </button>
          <button
            class={`tab ${activeTab() === "suggestions" ? "active" : ""}`}
            onClick={() => setActiveTab("suggestions")}
          >
            💡 智能建议
          </button>
        </div>

        <div class="card-body">
          {activeTab() === "alerts" && (
            <div class="space-y-4">
              <div class="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
                <div class="flex gap-2">
                  {["全部", "严重", "警告", "信息"].map(lvl => {
                    const count = lvl === "全部" ? store.alerts().length :
                      store.alerts().filter(a => getLevelLabel(a.level) === lvl).length;
                    return (
                      <span class="text-sm text-gray-600">
                        {lvl}: <span class="font-medium">{count}</span>
                      </span>
                    );
                  })}
                </div>
              </div>

              <div class="space-y-3">
                {store.alerts().length === 0 ? (
                  <div class="p-8 text-center text-gray-500">
                    🎉 暂无预警信息
                  </div>
                ) : (
                  store.alerts().map(alert => (
                    <div
                      class={`p-4 rounded-lg border transition-colors cursor-pointer ${
                        alert.isRead
                          ? "bg-gray-50 border-gray-200"
                          : alert.level === "CRITICAL"
                            ? "bg-red-50 border-red-200"
                            : alert.level === "WARNING"
                              ? "bg-yellow-50 border-yellow-200"
                              : "bg-blue-50 border-blue-200"
                      }`}
                      onClick={() => !alert.isRead && handleMarkRead(alert.id)}
                    >
                      <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div class="flex-1">
                          <div class="flex items-center gap-2 mb-1">
                            <span class={getLevelBadge(alert.level)}>{getLevelLabel(alert.level)}</span>
                            <span class="text-xs text-gray-500">{alert.type}</span>
                            {alert.isRead && <span class="text-xs text-gray-400">(已读)</span>}
                          </div>
                          <p class="text-gray-800">{alert.message}</p>
                          <p class="text-xs text-gray-500 mt-1">
                            生成时间: {formatDate(alert.createdAt)}
                            {alert.resolvedAt && (
                              <span class="ml-4">处理时间: {formatDate(alert.resolvedAt)}</span>
                            )}
                          </p>
                        </div>
                        <div class="flex gap-2 shrink-0">
                          {!alert.resolvedAt && canEdit(store.currentUser()?.role || "") && (
                            <button
                              class="btn btn-primary btn-sm"
                              onClick={e => {
                                e.stopPropagation();
                                handleResolve(alert.id);
                              }}
                            >
                              标记已处理
                            </button>
                          )}
                          {!alert.isRead && (
                            <button
                              class="btn btn-secondary btn-sm"
                              onClick={e => {
                                e.stopPropagation();
                                handleMarkRead(alert.id);
                              }}
                            >
                              已读
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab() === "cost" && (
            <div class="space-y-6">
              <div class="grid-3">
                <div class="p-4 bg-blue-50 rounded-lg">
                  <div class="text-sm text-gray-600 mb-1">库存总价值</div>
                  <div class="text-2xl font-bold text-blue-700">{formatCurrency(costStats.totalInventory)}</div>
                </div>
                <div class="p-4 bg-green-50 rounded-lg">
                  <div class="text-sm text-gray-600 mb-1">月均消耗</div>
                  <div class="text-2xl font-bold text-green-700">{formatCurrency(costStats.monthlyUsage)}</div>
                </div>
                <div class="p-4 bg-purple-50 rounded-lg">
                  <div class="text-sm text-gray-600 mb-1">年度预测</div>
                  <div class="text-2xl font-bold text-purple-700">{formatCurrency(costStats.annualForecast)}</div>
                </div>
              </div>

              <div>
                <div class="mb-4">
                  <h4 class="font-semibold mb-2">分类成本分布</h4>
                  <div class="flex flex-wrap gap-2 mb-4">
                    <button
                      class={`btn btn-sm ${selectedCategory() === null ? "btn-primary" : "btn-secondary"}`}
                      onClick={() => setSelectedCategory(null)}
                    >
                      全部
                    </button>
                    {costStats.costByCategory.map(cat => (
                      <button
                        class={`btn btn-sm ${selectedCategory() === cat.category ? "btn-primary" : "btn-secondary"}`}
                        onClick={() => setSelectedCategory(cat.category)}
                      >
                        {cat.category}
                      </button>
                    ))}
                  </div>
                </div>

                <div class="space-y-4">
                  {filteredCostData().map(cat => {
                    const total = costStats.totalInventory;
                    const percentage = (cat.value / total) * 100;
                    return (
                      <div key={cat.category}>
                        <div class="flex justify-between text-sm mb-1">
                          <span class="font-medium">{cat.category}</span>
                          <span class="text-gray-600">
                            {formatCurrency(cat.value)} ({percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <div class="h-6 bg-gray-100 rounded-full overflow-hidden relative">
                          <div
                            class="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                            style={{ width: `${Math.max(percentage, 5)}%` }}
                          >
                            <span class="text-white text-xs font-medium">
                              {cat.count} 种
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 class="font-semibold mb-4">月度使用趋势 (实际 vs 预测)</h4>
                <div class="space-y-3">
                  {costStats.usageTrend.map((item, idx) => {
                    const maxVal = Math.max(...costStats.usageTrend.map(t => Math.max(t.usage, t.forecast)));
                    return (
                      <div key={item.month}>
                        <div class="flex justify-between text-sm mb-1">
                          <span class="font-medium">{item.month}</span>
                          <span class="text-gray-500">
                            实际: {formatCurrency(item.usage)} | 预测: {formatCurrency(item.forecast)}
                          </span>
                        </div>
                        <div class="h-5 bg-gray-100 rounded-full overflow-hidden relative">
                          <div
                            class="absolute left-0 top-0 h-full bg-green-500 rounded-l-full opacity-80"
                            style={{ width: `${(item.usage / maxVal) * 100}%` }}
                          ></div>
                          <div
                            class="absolute left-0 top-0 h-full border-2 border-blue-500 rounded-l-full"
                            style={{ width: `${(item.forecast / maxVal) * 100}%`, background: "transparent" }}
                          ></div>
                        </div>
                        <div class="flex gap-4 text-xs text-gray-500 mt-1">
                          <span>▬ 实际使用</span>
                          <span>▭ 预测值</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab() === "suggestions" && (
            <div class="space-y-6">
              <div>
                <h4 class="font-semibold mb-4 flex items-center gap-2">
                  📦 补货建议
                  <span class="text-xs text-gray-500 font-normal">基于库存阈值与历史消耗智能生成</span>
                </h4>
                <div class="grid-2">
                  {costStats.replenishmentSuggestions.map(sug => (
                    <div key={sug.id} class="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
                      <div class="flex items-start justify-between mb-2">
                        <div>
                          <div class="font-medium flex items-center gap-2">
                            {sug.reagentName}
                            <span class={`badge ${sug.priority === "high" ? "badge-expired" : "badge-low-stock"}`}>
                              {sug.priority === "high" ? "高优先级" : "中优先级"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div class="grid grid-cols-2 gap-2 text-sm mb-3">
                        <div>
                          <span class="text-gray-500">当前库存:</span>
                          <span class={`ml-2 font-medium ${sug.currentStock <= 5 ? "text-red-600" : ""}`}>
                            {sug.currentStock}
                          </span>
                        </div>
                        <div>
                          <span class="text-gray-500">安全阈值:</span>
                          <span class="ml-2">{sug.minThreshold}</span>
                        </div>
                        <div>
                          <span class="text-gray-500">建议补货:</span>
                          <span class="ml-2 font-medium text-blue-600">{sug.suggestedQuantity}</span>
                        </div>
                      </div>
                      <p class="text-sm text-gray-600 mb-3">{sug.reason}</p>
                      {canEdit(store.currentUser()?.role || "") && (
                        <button
                          class="btn btn-primary btn-sm w-full"
                          onClick={() => handleApplySuggestion(sug)}
                        >
                          生成补货计划
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 class="font-semibold mb-4 flex items-center gap-2">
                  🔄 替代方案建议
                  <span class="text-xs text-gray-500 font-normal">可降低成本的替代试剂耗材</span>
                </h4>
                <div class="space-y-3">
                  {costStats.alternativeSuggestions.map(alt => (
                    <div key={alt.id} class="p-4 border border-gray-200 rounded-lg">
                      <div class="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div class="flex-1">
                          <div class="text-sm text-gray-500">当前使用</div>
                          <div class="font-medium">{alt.original}</div>
                        </div>
                        <div class="text-2xl text-blue-500">→</div>
                        <div class="flex-1">
                          <div class="text-sm text-gray-500">推荐替代</div>
                          <div class="font-medium text-green-600">{alt.alternative}</div>
                        </div>
                        <div class="flex-1">
                          <div class="flex gap-2 text-sm">
                            <span class="px-2 py-1 bg-green-100 text-green-700 rounded">{alt.priceDiff}</span>
                            <span class="px-2 py-1 bg-blue-100 text-blue-700 rounded">{alt.availability}</span>
                          </div>
                        </div>
                      </div>
                      <p class="text-sm text-gray-600 mt-2">{alt.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <AppProvider>
      <Layout>
        <DashboardPage />
      </Layout>
    </AppProvider>
  );
}
