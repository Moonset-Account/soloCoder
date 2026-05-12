import { Component, createSignal, createEffect } from 'solid-js'
import { Layout } from '~/components/layout/Layout'
import { Button } from '~/components/ui/Button'
import { Input } from '~/components/ui/Input'
import { Table } from '~/components/ui/Table'
import { Modal } from '~/components/ui/Modal'

interface Customer {
  id: string
  name: string
  contact?: string
  phone?: string
  email?: string
  address?: string
  orders?: any[]
  expenses?: any[]
}

const CustomersPage: Component = () => {
  const [customers, setCustomers] = createSignal<Customer[]>([])
  const [loading, setLoading] = createSignal(true)
  const [modalOpen, setModalOpen] = createSignal(false)
  const [searchTerm, setSearchTerm] = createSignal('')

  const [newCustomer, setNewCustomer] = createSignal({
    name: '',
    contact: '',
    phone: '',
    email: '',
    address: ''
  })

  createEffect(() => {
    loadCustomers()
  })

  const loadCustomers = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/customers')
      const data = await res.json()
      setCustomers(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('加载客户失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredCustomers = () => {
    if (!searchTerm()) return customers()
    return customers().filter(c =>
      c.name.includes(searchTerm()) || (c.contact && c.contact.includes(searchTerm()))
    )
  }

  const handleCreateCustomer = async () => {
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCustomer())
      })
      if (res.ok) {
        loadCustomers()
        setModalOpen(false)
        setNewCustomer({
          name: '',
          contact: '',
          phone: '',
          email: '',
          address: ''
        })
      }
    } catch (error) {
      console.error('创建客户失败:', error)
    }
  }

  const handleDeleteCustomer = async (id: string) => {
    if (!confirm('确定要删除此客户吗？相关的订单和费用记录也会被删除。')) return
    try {
      await fetch(`/api/customers?id=${id}`, { method: 'DELETE' })
      loadCustomers()
    } catch (error) {
      console.error('删除客户失败:', error)
    }
  }

  const customerColumns = [
    { key: 'name', header: '客户名称', sortable: true },
    { key: 'contact', header: '联系人' },
    { key: 'phone', header: '联系电话' },
    { key: 'email', header: '邮箱' },
    { key: 'address', header: '地址' },
    { key: 'orders', header: '订单数', render: (row: Customer) => row.orders?.length || 0 },
    { key: 'actions', header: '操作', render: (row: Customer) => (
      <Button variant="danger" size="sm" onClick={() => handleDeleteCustomer(row.id)}>删除</Button>
    )}
  ]

  return (
    <Layout>
      <div class="space-y-6">
        <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <Input
            value={searchTerm()}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="搜索客户名称或联系人..."
            class="w-64"
          />
            <Button onClick={() => setModalOpen(true)}>新增客户</Button>
          </div>
        </div>

        <div class="bg-white rounded-xl shadow-sm border border-gray-100">
          <div class="p-4 border-b border-gray-200">
            <h2 class="text-lg font-semibold text-gray-900">客户列表</h2>
          </div>
          <div class="p-4">
            <Table
              data={filteredCustomers()}
              columns={customerColumns}
              loading={loading()}
              emptyText="暂无客户记录"
            />
          </div>
        </div>

        <Modal isOpen={modalOpen()} onClose={() => setModalOpen(false)} title="新增客户">
          <div class="space-y-4">
            <Input
              label="客户名称"
              value={newCustomer().name}
              onChange={(e) => setNewCustomer({ ...newCustomer(), name: e.target.value })}
              placeholder="请输入客户名称"
            />
            <Input
              label="联系人"
              value={newCustomer().contact}
              onChange={(e) => setNewCustomer({ ...newCustomer(), contact: e.target.value })}
              placeholder="请输入联系人姓名"
            />
            <Input
              label="联系电话"
              value={newCustomer().phone}
              onChange={(e) => setNewCustomer({ ...newCustomer(), phone: e.target.value })}
              placeholder="请输入联系电话"
            />
            <Input
              label="邮箱地址"
              type="email"
              value={newCustomer().email}
              onChange={(e) => setNewCustomer({ ...newCustomer(), email: e.target.value })}
              placeholder="请输入邮箱地址"
            />
            <Input
              label="地址"
              value={newCustomer().address}
              onChange={(e) => setNewCustomer({ ...newCustomer(), address: e.target.value })}
              placeholder="请输入地址"
            />
            <div class="flex justify-end gap-2 pt-4">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>取消</Button>
              <Button onClick={handleCreateCustomer}>确认创建</Button>
            </div>
          </div>
        </Modal>
      </div>
    </Layout>
  )
}

export default CustomersPage
