import { Component, createSignal, createEffect, Show } from 'solid-js'
import { Layout } from '~/components/layout/Layout'
import { Button } from '~/components/ui/Button'
import { Input } from '~/components/ui/Input'
import { Select } from '~/components/ui/Select'
import { Table } from '~/components/ui/Table'
import { Badge } from '~/components/ui/Badge'
import { Modal } from '~/components/ui/Modal'

interface Order {
  id: string
  orderNo: string
  productName: string
  specification: string
  quantity: number
  paperType?: string
  paperSize?: string
  colorMode: string
  status: string
  customer?: { name: string }
  createdAt: string
}

const OrdersPage: Component = () => {
  const [orders, setOrders] = createSignal<Order[]>([])
  const [loading, setLoading] = createSignal(true)
  const [modalOpen, setModalOpen] = createSignal(false)
  const [filterStatus, setFilterStatus] = createSignal('all')
  const [filterColor, setFilterColor] = createSignal('all')

  const [newOrder, setNewOrder] = createSignal({
    productName: '',
    specification: '',
    quantity: '',
    paperType: '',
    paperSize: '',
    colorMode: '彩色'
  })

  createEffect(() => {
    loadOrders()
  })

  const loadOrders = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/orders')
      const data = await res.json()
      setOrders(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('加载订单失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredOrders = () => {
    return orders().filter(o => {
      if (filterStatus() !== 'all' && o.status !== filterStatus()) return false
      if (filterColor() !== 'all' && o.colorMode !== filterColor()) return false
      return true
    })
  }

  const handleCreateOrder = async () => {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newOrder(),
          quantity: parseInt(newOrder().quantity) || 0
        })
      })
      if (res.ok) {
        loadOrders()
        setModalOpen(false)
        setNewOrder({
          productName: '',
          specification: '',
          quantity: '',
          paperType: '',
          paperSize: '',
          colorMode: '彩色'
        })
      }
    } catch (error) {
      console.error('创建订单失败:', error)
    }
  }

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await fetch(`/api/orders?id=${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })
      loadOrders()
    } catch (error) {
      console.error('更新订单状态失败:', error)
    }
  }

  const orderColumns = [
    { key: 'orderNo', header: '订单编号', sortable: true },
    { key: 'productName', header: '产品名称', sortable: true },
    { key: 'specification', header: '规格说明' },
    { key: 'quantity', header: '数量', sortable: true },
    { key: 'paperType', header: '纸张类型' },
    { key: 'colorMode', header: '彩色模式', render: (row: Order) => (
      <Badge variant={row.colorMode === '彩色' ? 'info' : 'neutral'}>
        {row.colorMode}
      </Badge>
    )},
    { key: 'customer', header: '客户', render: (row: Order) => row.customer?.name || '-' },
    { key: 'status', header: '状态', render: (row: Order) => {
      const variants: Record<string, any> = {
        'pending': 'warning',
        'in_progress': 'info',
        'completed': 'success'
      }
      const labels: Record<string, string> = {
        'pending': '待处理',
        'in_progress': '进行中',
        'completed': '已完成'
      }
      return <Badge variant={variants[row.status] || 'neutral'}>{labels[row.status] || row.status}</Badge>
    }},
    { key: 'actions', header: '操作', render: (row: Order) => (
      <div class="flex gap-2">
        {row.status === 'pending' && (
          <Button size="sm" variant="outline" onClick={() => handleUpdateStatus(row.id, 'in_progress')}>
            开始生产
          </Button>
        )}
        {row.status === 'in_progress' && (
          <Button size="sm" variant="success" onClick={() => handleUpdateStatus(row.id, 'completed')}>
            完成
          </Button>
        )}
      </div>
    )}
  ]

  return (
    <Layout>
      <div class="space-y-6">
        <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex flex-wrap items-center gap-3">
              <Select
                value={filterStatus()}
                onChange={(e) => setFilterStatus(e.target.value)}
                options={[
                  { value: 'all', label: '全部状态' },
                  { value: 'pending', label: '待处理' },
                  { value: 'in_progress', label: '进行中' },
                  { value: 'completed', label: '已完成' }
                ]}
                class="w-32"
              />
              <Select
                value={filterColor()}
                onChange={(e) => setFilterColor(e.target.value)}
                options={[
                  { value: 'all', label: '全部颜色' },
                  { value: '彩色', label: '彩色' },
                  { value: '黑白', label: '黑白' }
                ]}
                class="w-32"
              />
            </div>
            <Button onClick={() => setModalOpen(true)}>新建订单</Button>
          </div>
        </div>

        <div class="bg-white rounded-xl shadow-sm border border-gray-100">
          <div class="p-4 border-b border-gray-200">
            <h2 class="text-lg font-semibold text-gray-900">订单列表</h2>
          </div>
          <div class="p-4">
            <Table
              data={filteredOrders()}
              columns={orderColumns}
              loading={loading()}
              emptyText="暂无订单记录"
            />
          </div>
        </div>

        <Modal isOpen={modalOpen()} onClose={() => setModalOpen(false)} title="新建订单">
          <div class="space-y-4">
            <Input
              label="产品名称"
              value={newOrder().productName}
              onChange={(e) => setNewOrder({ ...newOrder(), productName: e.target.value })}
              placeholder="如：企业宣传册、包装盒"
            />
            <Input
              label="规格说明"
              value={newOrder().specification}
              onChange={(e) => setNewOrder({ ...newOrder(), specification: e.target.value })}
              placeholder="如：A4 双面彩印"
            />
            <Input
              label="数量"
              type="number"
              value={newOrder().quantity}
              onChange={(e) => setNewOrder({ ...newOrder(), quantity: e.target.value })}
              placeholder="印刷数量"
            />
            <Input
              label="纸张类型"
              value={newOrder().paperType}
              onChange={(e) => setNewOrder({ ...newOrder(), paperType: e.target.value })}
              placeholder="如：铜版纸、白卡"
            />
            <Input
              label="纸张尺寸"
              value={newOrder().paperSize}
              onChange={(e) => setNewOrder({ ...newOrder(), paperSize: e.target.value })}
              placeholder="如：A4、对开"
            />
            <Select
              label="彩色模式"
              value={newOrder().colorMode}
              onChange={(e) => setNewOrder({ ...newOrder(), colorMode: e.target.value })}
              options={[
                { value: '彩色', label: '彩色' },
                { value: '黑白', label: '黑白' }
              ]}
            />
            <div class="flex justify-end gap-2 pt-4">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>取消</Button>
              <Button onClick={handleCreateOrder}>确认创建</Button>
            </div>
          </div>
        </Modal>
      </div>
    </Layout>
  )
}

export default OrdersPage
