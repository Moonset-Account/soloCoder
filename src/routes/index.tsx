import { Component, createSignal, createEffect, For, Show } from 'solid-js'
import { Layout } from '~/components/layout/Layout'
import { Button } from '~/components/ui/Button'
import { Input } from '~/components/ui/Input'
import { Select } from '~/components/ui/Select'
import { Table } from '~/components/ui/Table'
import { Badge } from '~/components/ui/Badge'
import { Modal } from '~/components/ui/Modal'

interface Expense {
  id: string
  expenseNo: string
  type: string
  category: string
  amount: number
  description: string
  status: string
  isVerified: boolean
  verifiedBy?: string
  customer?: { name: string }
  order?: { orderNo: string }
  createdAt: string
}

interface Account {
  id: string
  accountNo: string
  type: string
  amount: number
  paymentMethod?: string
  status: string
  isReconciled: boolean
  customer?: { name: string }
  expense?: { expenseNo: string }
  createdAt: string
}

const AccountingPage: Component = () => {
  const [expenses, setExpenses] = createSignal<Expense[]>([])
  const [accounts, setAccounts] = createSignal<Account[]>([])
  const [loading, setLoading] = createSignal(true)
  const [expenseModalOpen, setExpenseModalOpen] = createSignal(false)
  const [accountModalOpen, setAccountModalOpen] = createSignal(false)
  const [selectedExpenses, setSelectedExpenses] = createSignal<Set<number>>(new Set())
  const [selectedAccounts, setSelectedAccounts] = createSignal<Set<number>>(new Set())
  const [activeTab, setActiveTab] = createSignal<'expenses' | 'accounts'>('expenses')
  const [filterType, setFilterType] = createSignal('all')
  const [filterStatus, setFilterStatus] = createSignal('all')

  const [newExpense, setNewExpense] = createSignal({
    type: 'income',
    category: '',
    amount: '',
    description: '',
    customerId: '',
    orderId: ''
  })

  const [newAccount, setNewAccount] = createSignal({
    type: 'income',
    amount: '',
    paymentMethod: '',
    transactionNo: '',
    customerId: '',
    expenseId: '',
    operator: ''
  })

  createEffect(() => {
    loadData()
  })

  const loadData = async () => {
    try {
      setLoading(true)
      const [expensesRes, accountsRes] = await Promise.all([
        fetch('/api/expenses'),
        fetch('/api/accounts')
      ])
      const expensesData = await expensesRes.json()
      const accountsData = await accountsRes.json()
      setExpenses(Array.isArray(expensesData) ? expensesData : [])
      setAccounts(Array.isArray(accountsData) ? accountsData : [])
    } catch (error) {
      console.error('加载数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredExpenses = () => {
    return expenses().filter(e => {
      if (filterType() !== 'all' && e.type !== filterType()) return false
      if (filterStatus() !== 'all' && e.status !== filterStatus()) return false
      return true
    })
  }

  const filteredAccounts = () => {
    return accounts().filter(a => {
      if (filterType() !== 'all' && a.type !== filterType()) return false
      if (filterStatus() !== 'all' && a.status !== filterStatus()) return false
      return true
    })
  }

  const handleCreateExpense = async () => {
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newExpense())
      })
      if (res.ok) {
        loadData()
        setExpenseModalOpen(false)
        setNewExpense({ type: 'income', category: '', amount: '', description: '', customerId: '', orderId: '' })
      }
    } catch (error) {
      console.error('创建费用失败:', error)
    }
  }

  const handleCreateAccount = async () => {
    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAccount())
      })
      if (res.ok) {
        loadData()
        setAccountModalOpen(false)
        setNewAccount({ type: 'income', amount: '', paymentMethod: '', transactionNo: '', customerId: '', expenseId: '', operator: '' })
      }
    } catch (error) {
      console.error('创建账务失败:', error)
    }
  }

  const handleBatchVerify = async () => {
    const selected = selectedExpenses()
    const items = filteredExpenses()
    for (const idx of Array.from(selected)) {
      const expense = items[idx]
      await fetch(`/api/expenses?id=${expense.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'confirmed', isVerified: true, verifiedBy: '管理员' })
      })
    }
    setSelectedExpenses(new Set())
    loadData()
  }

  const handleBatchReconcile = async () => {
    const selected = selectedAccounts()
    const items = filteredAccounts()
    for (const idx of Array.from(selected)) {
      const account = items[idx]
      await fetch(`/api/accounts?id=${account.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed', isReconciled: true })
      })
    }
    setSelectedAccounts(new Set())
    loadData()
  }

  const expenseColumns = [
    { key: 'expenseNo', header: '费用编号', sortable: true },
    { key: 'type', header: '类型', render: (row: Expense) => (
      <Badge variant={row.type === 'income' ? 'success' : 'danger'}>
        {row.type === 'income' ? '收入' : '支出'}
      </Badge>
    )},
    { key: 'category', header: '分类', sortable: true },
    { key: 'amount', header: '金额', render: (row: Expense) => `¥${row.amount.toFixed(2)}` },
    { key: 'description', header: '描述' },
    { key: 'customer', header: '客户', render: (row: Expense) => row.customer?.name || '-' },
    { key: 'status', header: '状态', render: (row: Expense) => (
      <Badge variant={row.status === 'confirmed' ? 'success' : row.isVerified ? 'info' : 'warning'}>
        {row.status === 'confirmed' ? '已确认' : row.isVerified ? '已审核' : '待确认'}
      </Badge>
    )},
    { key: 'createdAt', header: '创建时间', render: (row: Expense) => new Date(row.createdAt).toLocaleDateString('zh-CN') }
  ]

  const accountColumns = [
    { key: 'accountNo', header: '账务编号', sortable: true },
    { key: 'type', header: '类型', render: (row: Account) => (
      <Badge variant={row.type === 'income' ? 'success' : 'danger'}>
        {row.type === 'income' ? '收入' : '支出'}
      </Badge>
    )},
    { key: 'amount', header: '金额', render: (row: Account) => `¥${row.amount.toFixed(2)}` },
    { key: 'paymentMethod', header: '支付方式', render: (row: Account) => row.paymentMethod || '-' },
    { key: 'customer', header: '客户', render: (row: Account) => row.customer?.name || '-' },
    { key: 'status', header: '状态', render: (row: Account) => (
      <Badge variant={row.isReconciled ? 'success' : row.status === 'completed' ? 'info' : 'warning'}>
        {row.isReconciled ? '已核销' : row.status === 'completed' ? '已完成' : '待处理'}
      </Badge>
    )},
    { key: 'createdAt', header: '创建时间', render: (row: Account) => new Date(row.createdAt).toLocaleDateString('zh-CN') }
  ]

  const totalIncome = () => filteredExpenses().filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0)
  const totalExpense = () => filteredExpenses().filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0)
  const pendingCount = () => filteredExpenses().filter(e => e.status === 'unconfirmed').length

  return (
    <Layout>
      <div class="space-y-6">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-500">总收入</p>
                <p class="text-2xl font-bold text-green-600">¥{totalIncome().toFixed(2)}</p>
              </div>
              <div class="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
          <div class="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-500">总支出</p>
                <p class="text-2xl font-bold text-red-600">¥{totalExpense().toFixed(2)}</p>
              </div>
              <div class="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <svg class="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
          </div>
          <div class="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-500">净利润</p>
                <p class="text-2xl font-bold text-blue-600">¥{(totalIncome() - totalExpense()).toFixed(2)}</p>
              </div>
              <div class="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
            </div>
          </div>
          <div class="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm text-gray-500">待确认</p>
                <p class="text-2xl font-bold text-yellow-600">{pendingCount()} 笔</p>
              </div>
              <div class="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <svg class="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-xl shadow-sm border border-gray-100">
          <div class="border-b border-gray-200">
            <div class="flex">
              <button
                onClick={() => setActiveTab('expenses')}
                class={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab() === 'expenses'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-800'
                }`}
              >
                费用记录
              </button>
              <button
                onClick={() => setActiveTab('accounts')}
                class={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab() === 'accounts'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-800'
                }`}
              >
                账务流水
              </button>
            </div>
          </div>

          <div class="p-4 border-b border-gray-200">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div class="flex flex-wrap items-center gap-3">
                <Select
                  value={filterType()}
                  onChange={(e) => setFilterType(e.target.value)}
                  options={[
                    { value: 'all', label: '全部类型' },
                    { value: 'income', label: '收入' },
                    { value: 'expense', label: '支出' }
                  ]}
                  class="w-32"
                />
                <Select
                  value={filterStatus()}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  options={[
                    { value: 'all', label: '全部状态' },
                    { value: 'unconfirmed', label: '待确认' },
                    { value: 'confirmed', label: '已确认' }
                  ]}
                  class="w-32"
                />
              </div>
              <div class="flex items-center gap-2">
                <Show when={(activeTab() === 'expenses' ? selectedExpenses() : selectedAccounts()).size > 0}>
                  <Button
                    variant="success"
                    size="sm"
                    onClick={activeTab() === 'expenses' ? handleBatchVerify : handleBatchReconcile}
                  >
                    批量{activeTab() === 'expenses' ? '审核' : '核销'}
                    <span class="ml-1">({(activeTab() === 'expenses' ? selectedExpenses() : selectedAccounts()).size})</span>
                  </Button>
                </Show>
                <Button
                  size="sm"
                  onClick={() => activeTab() === 'expenses' ? setExpenseModalOpen(true) : setAccountModalOpen(true)}
                >
                  新增{activeTab() === 'expenses' ? '费用' : '账务'}
                </Button>
              </div>
            </div>
          </div>

          <div class="p-4">
            <Show when={activeTab() === 'expenses'}>
              <Table
                data={filteredExpenses()}
                columns={expenseColumns}
                selectable
                selectedRows={selectedExpenses()}
                onSelectionChange={setSelectedExpenses}
                loading={loading()}
                emptyText="暂无费用记录"
              />
            </Show>
            <Show when={activeTab() === 'accounts'}>
              <Table
                data={filteredAccounts()}
                columns={accountColumns}
                selectable
                selectedRows={selectedAccounts()}
                onSelectionChange={setSelectedAccounts}
                loading={loading()}
                emptyText="暂无账务记录"
              />
            </Show>
          </div>
        </div>
      </div>

      <Modal isOpen={expenseModalOpen()} onClose={() => setExpenseModalOpen(false)} title="新增费用记录">
        <div class="space-y-4">
          <Select
            label="类型"
            value={newExpense().type}
            onChange={(e) => setNewExpense({ ...newExpense(), type: e.target.value })}
            options={[
              { value: 'income', label: '收入' },
              { value: 'expense', label: '支出' }
            ]}
          />
          <Input
            label="分类"
            value={newExpense().category}
            onChange={(e) => setNewExpense({ ...newExpense(), category: e.target.value })}
            placeholder="如：印刷费、材料费、人工费"
          />
          <Input
            label="金额"
            type="number"
            value={newExpense().amount}
            onChange={(e) => setNewExpense({ ...newExpense(), amount: e.target.value })}
            placeholder="0.00"
          />
          <Input
            label="描述"
            value={newExpense().description}
            onChange={(e) => setNewExpense({ ...newExpense(), description: e.target.value })}
            placeholder="费用描述说明"
          />
          <div class="flex justify-end gap-2 pt-4">
            <Button variant="secondary" onClick={() => setExpenseModalOpen(false)}>取消</Button>
            <Button onClick={handleCreateExpense}>确认添加</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={accountModalOpen()} onClose={() => setAccountModalOpen(false)} title="新增账务记录">
        <div class="space-y-4">
          <Select
            label="类型"
            value={newAccount().type}
            onChange={(e) => setNewAccount({ ...newAccount(), type: e.target.value })}
            options={[
              { value: 'income', label: '收入' },
              { value: 'expense', label: '支出' }
            ]}
          />
          <Input
            label="金额"
            type="number"
            value={newAccount().amount}
            onChange={(e) => setNewAccount({ ...newAccount(), amount: e.target.value })}
            placeholder="0.00"
          />
          <Select
            label="支付方式"
            value={newAccount().paymentMethod}
            onChange={(e) => setNewAccount({ ...newAccount(), paymentMethod: e.target.value })}
            options={[
              { value: '', label: '选择支付方式' },
              { value: '银行转账', label: '银行转账' },
              { value: '现金', label: '现金' },
              { value: '微信支付', label: '微信支付' },
              { value: '支付宝', label: '支付宝' }
            ]}
          />
          <Input
            label="交易单号"
            value={newAccount().transactionNo}
            onChange={(e) => setNewAccount({ ...newAccount(), transactionNo: e.target.value })}
            placeholder="选填：银行交易号或支付单号"
          />
          <Input
            label="操作员"
            value={newAccount().operator}
            onChange={(e) => setNewAccount({ ...newAccount(), operator: e.target.value })}
            placeholder="操作员姓名"
          />
          <div class="flex justify-end gap-2 pt-4">
            <Button variant="secondary" onClick={() => setAccountModalOpen(false)}>取消</Button>
            <Button onClick={handleCreateAccount}>确认添加</Button>
          </div>
        </div>
      </Modal>
    </Layout>
  )
}

export default AccountingPage
