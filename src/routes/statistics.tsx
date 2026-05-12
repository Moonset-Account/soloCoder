import { Component, createSignal, createEffect, For, Show } from 'solid-js'
import { Layout } from '~/components/layout/Layout'
import { Badge } from '~/components/ui/Badge'
import { Button } from '~/components/ui/Button'
import { Table } from '~/components/ui/Table'

interface StatisticsData {
  financial: {
    totalIncome: number
    totalExpense: number
    profit: number
    pendingIncome: number
    pendingExpense: number
  }
  production: {
    totalInput: number
    totalOutput: number
    totalWaste: number
    averageYield: number
  }
  orders: {
    total: number
    pending: number
    inProgress: number
    completed: number
  }
  expenses: {
    total: number
    unconfirmed: number
    confirmed: number
    verified: number
  }
  categoryBreakdown: Record<string, { income: number; expense: number }>
  customerStats: any[]
  anomalies: Array<{
    type: string
    message: string
    count: number
    items: any[]
  }>
}

const StatisticsPage: Component = () => {
  const [data, setData] = createSignal<StatisticsData | null>(null)
  const [loading, setLoading] = createSignal(true)
  const [startDate, setStartDate] = createSignal('')
  const [endDate, setEndDate] = createSignal('')

  createEffect(() => {
    loadStatistics()
  })

  const loadStatistics = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (startDate()) params.set('startDate', startDate())
      if (endDate()) params.set('endDate', endDate())
      
      const res = await fetch(`/api/statistics?${params.toString()}`)
      const result = await res.json()
      setData(result)
    } catch (error) {
      console.error('加载统计数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const anomalyColumns = [
    { key: 'type', header: '类型', render: (row: any) => (
      <Badge variant={row.type === 'low_yield' ? 'danger' : 'warning'}>
        {row.type === 'low_yield' ? '成品率低' : row.type === 'unconfirmed_expenses' ? '待审核' : '待核销'}
      </Badge>
    )},
    { key: 'message', header: '异常说明' },
    { key: 'count', header: '数量', render: (row: any) => `${row.count} 条` }
  ]

  return (
    <Layout>
      <div class="space-y-6">
        <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <h2 class="text-lg font-semibold text-gray-900">数据筛选</h2>
            <div class="flex flex-wrap items-center gap-3">
              <div class="flex items-center gap-2">
                <label class="text-sm text-gray-600">开始日期:</label>
                <input
                  type="date"
                  value={startDate()}
                  onChange={(e) => setStartDate(e.target.value)}
                  class="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div class="flex items-center gap-2">
                <label class="text-sm text-gray-600">结束日期:</label>
                <input
                  type="date"
                  value={endDate()}
                  onChange={(e) => setEndDate(e.target.value)}
                  class="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <Button size="sm" onClick={loadStatistics}>查询</Button>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-5 text-white">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-green-100 text-sm">总收入</p>
                <p class="text-2xl font-bold">¥{(data()?.financial.totalIncome || 0).toFixed(2)}</p>
              </div>
              <div class="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
          <div class="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-5 text-white">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-red-100 text-sm">总支出</p>
                <p class="text-2xl font-bold">¥{(data()?.financial.totalExpense || 0).toFixed(2)}</p>
              </div>
              <div class="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
          </div>
          <div class="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-5 text-white">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-blue-100 text-sm">净利润</p>
                <p class="text-2xl font-bold">¥{(data()?.financial.profit || 0).toFixed(2)}</p>
              </div>
              <div class="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
            </div>
          </div>
          <div class="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-purple-100 text-sm">平均成品率</p>
                <p class="text-2xl font-bold">{((data()?.production.averageYield || 0) * 100).toFixed(1)}%</p>
              </div>
              <div class="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h3 class="text-lg font-semibold text-gray-900 mb-4">订单统计</h3>
            <div class="grid grid-cols-2 gap-4">
              <div class="p-4 bg-blue-50 rounded-lg">
                <p class="text-sm text-blue-600">总订单数</p>
                <p class="text-2xl font-bold text-blue-700">{data()?.orders.total || 0}</p>
              </div>
              <div class="p-4 bg-yellow-50 rounded-lg">
                <p class="text-sm text-yellow-600">待处理</p>
                <p class="text-2xl font-bold text-yellow-700">{data()?.orders.pending || 0}</p>
              </div>
              <div class="p-4 bg-purple-50 rounded-lg">
                <p class="text-sm text-purple-600">进行中</p>
                <p class="text-2xl font-bold text-purple-700">{data()?.orders.inProgress || 0}</p>
              </div>
              <div class="p-4 bg-green-50 rounded-lg">
                <p class="text-sm text-green-600">已完成</p>
                <p class="text-2xl font-bold text-green-700">{data()?.orders.completed || 0}</p>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h3 class="text-lg font-semibold text-gray-900 mb-4">生产统计</h3>
            <div class="space-y-4">
              <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span class="text-gray-600">总投入数量</span>
                <span class="font-semibold text-gray-900">{data()?.production.totalInput || 0}</span>
              </div>
              <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span class="text-gray-600">总产出数量</span>
                <span class="font-semibold text-gray-900">{data()?.production.totalOutput || 0}</span>
              </div>
              <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span class="text-gray-600">损耗数量</span>
                <span class="font-semibold text-red-600">{data()?.production.totalWaste || 0}</span>
              </div>
              <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span class="text-gray-600">成品率</span>
                <span class="font-semibold text-green-600">{((data()?.production.averageYield || 0) * 100).toFixed(1)}%</span>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 class="text-lg font-semibold text-gray-900 mb-4">费用分类统计</h3>
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead>
                <tr class="border-b border-gray-200">
                  <th class="text-left py-3 px-4 text-sm font-medium text-gray-500">分类</th>
                  <th class="text-right py-3 px-4 text-sm font-medium text-gray-500">收入</th>
                  <th class="text-right py-3 px-4 text-sm font-medium text-gray-500">支出</th>
                  <th class="text-right py-3 px-4 text-sm font-medium text-gray-500">净额</th>
                </tr>
              </thead>
              <tbody>
                <For each={Object.entries(data()?.categoryBreakdown || {})}>
                  {([category, values]) => (
                    <tr class="border-b border-gray-100">
                      <td class="py-3 px-4 text-gray-900 font-medium">{category}</td>
                      <td class="py-3 px-4 text-right text-green-600">¥{values.income.toFixed(2)}</td>
                      <td class="py-3 px-4 text-right text-red-600">¥{values.expense.toFixed(2)}</td>
                      <td class={`py-3 px-4 text-right font-semibold ${(values.income - values.expense) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        ¥{(values.income - values.expense).toFixed(2)}
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </div>

        <div class="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-gray-900">异常提醒</h3>
            <Badge variant="danger">{data()?.anomalies.length || 0} 项待处理</Badge>
          </div>
          <Show when={!loading()}>
            <Table
              data={data()?.anomalies || []}
              columns={anomalyColumns}
              emptyText="暂无异常记录"
            />
          </Show>
        </div>
      </div>
    </Layout>
  )
}

export default StatisticsPage
