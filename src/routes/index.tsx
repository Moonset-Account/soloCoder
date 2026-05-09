import { A } from "@solidjs/router";
import Layout from "~/components/Layout";
import { AppProvider } from "~/lib/store";
import { stockSummary, costStats, mockBatches } from "~/lib/mockData";
import { createSignal, onMount } from "solid-js";
import LoadingState from "~/components/LoadingState";
import { getStatusBadgeClass, getStatusLabel, formatCurrency } from "~/lib/utils";

export default function Home() {
  const [loading, setLoading] = createSignal(true);

  onMount(() => {
    setTimeout(() => setLoading(false), 500);
  });

  return (
    <AppProvider>
      <Layout>
        {loading() ? (
          <LoadingState />
        ) : (
          <div class="space-y-6">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 class="text-2xl font-bold text-gray-900">实验室库存概览</h1>
                <p class="text-gray-500 mt-1">实时监控试剂耗材库存状态</p>
              </div>
              <div class="flex gap-2">
                <A href="/inventory" class="btn btn-primary">
                  📦 进入库存管理
                </A>
                <A href="/dashboard" class="btn btn-secondary">
                  📈 查看分析看板
                </A>
              </div>
            </div>

            <div class="stats-grid">
              <div class="stat-card">
                <div class="stat-value text-blue-600">{stockSummary.totalBatches}</div>
                <div class="stat-label">总批次数量</div>
                <div class="stat-change positive">覆盖 {stockSummary.totalReagents} 种试剂耗材</div>
              </div>
              <div class="stat-card">
                <div class="stat-value text-green-600">{stockSummary.availableBatches}</div>
                <div class="stat-label">正常可用</div>
                <div class="stat-change positive">状态良好</div>
              </div>
              <div class="stat-card">
                <div class="stat-value text-yellow-600">{stockSummary.lowStockBatches}</div>
                <div class="stat-label">库存不足</div>
                <div class="stat-change negative">需要关注</div>
              </div>
              <div class="stat-card">
                <div class="stat-value text-red-600">{stockSummary.expiredBatches + stockSummary.depletedBatches}</div>
                <div class="stat-label">异常批次</div>
                <div class="stat-change negative">过期或耗尽</div>
              </div>
              <div class="stat-card">
                <div class="stat-value text-purple-600">{formatCurrency(costStats.totalInventory)}</div>
                <div class="stat-label">库存总价值</div>
                <div class="stat-change positive">月消耗 {formatCurrency(costStats.monthlyUsage)}</div>
              </div>
            </div>

            <div class="grid-2">
              <div class="card">
                <div class="card-header flex items-center justify-between">
                  <span>库存分类分布</span>
                  <span class="text-xs text-gray-500">{stockSummary.categories.length} 个类别</span>
                </div>
                <div class="card-body">
                  <div class="space-y-3">
                    {costStats.costByCategory.map(cat => (
                      <div>
                        <div class="flex justify-between text-sm mb-1">
                          <span class="font-medium">{cat.category}</span>
                          <span class="text-gray-500">{cat.count} 种 · {formatCurrency(cat.value)}</span>
                        </div>
                        <div class="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            class="h-full bg-blue-500 rounded-full"
                            style={{ width: `${(cat.value / costStats.totalInventory) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div class="card">
                <div class="card-header flex items-center justify-between">
                  <span>批次状态概览</span>
                  <A href="/inventory" class="text-sm text-blue-600 hover:text-blue-700">查看全部 →</A>
                </div>
                <div class="card-body">
                  <div class="space-y-2">
                    {mockBatches.slice(0, 5).map(batch => (
                      <div class="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                        <div>
                          <div class="font-medium text-sm">{batch.reagentName}</div>
                          <div class="text-xs text-gray-500">批次: {batch.batchNumber}</div>
                        </div>
                        <div class="text-right">
                          <span class={`badge ${getStatusBadgeClass(batch.status)}`}>
                            {getStatusLabel(batch.status)}
                          </span>
                          <div class="text-xs text-gray-500 mt-1">{batch.quantity} {mockBatches.find(b => b.id === batch.id)?.reagentName.split("").slice(-1).join("")}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-header">快速操作</div>
              <div class="card-body">
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <A href="/inventory" class="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors text-center">
                    <div class="text-2xl mb-2">➕</div>
                    <div class="font-medium">新增库存</div>
                    <div class="text-xs text-gray-500 mt-1">录入新批次</div>
                  </A>
                  <A href="/inventory" class="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors text-center">
                    <div class="text-2xl mb-2">🔍</div>
                    <div class="font-medium">库存查询</div>
                    <div class="text-xs text-gray-500 mt-1">搜索和筛选</div>
                  </A>
                  <A href="/dashboard" class="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors text-center">
                    <div class="text-2xl mb-2">⚠️</div>
                    <div class="font-medium">预警处理</div>
                    <div class="text-xs text-gray-500 mt-1">查看异常</div>
                  </A>
                  <A href="/dashboard" class="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors text-center">
                    <div class="text-2xl mb-2">📊</div>
                    <div class="font-medium">成本分析</div>
                    <div class="text-xs text-gray-500 mt-1">财务统计</div>
                  </A>
                </div>
              </div>
            </div>
          </div>
        )}
      </Layout>
    </AppProvider>
  );
}
