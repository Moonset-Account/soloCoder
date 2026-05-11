import type { OrderStatus, PrintStatus } from '~/types'

export function formatDateTime(isoString: string | null): string {
  if (!isoString) return '-'
  
  const date = new Date(isoString)
  if (isNaN(date.getTime())) return '-'
  
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

export function formatDate(isoString: string | null): string {
  if (!isoString) return '-'
  
  const date = new Date(isoString)
  if (isNaN(date.getTime())) return '-'
  
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  
  return `${year}-${month}-${day}`
}

export function formatWeight(weight: number): string {
  if (weight >= 1000) {
    return `${(weight / 1000).toFixed(2)} 吨`
  }
  return `${weight.toFixed(2)} kg`
}

export function formatCurrency(amount: number): string {
  return `¥${amount.toFixed(2)}`
}

export function getOrderStatusText(status: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    pending: '待处理',
    weighing: '称重中',
    locked: '已锁定',
    printed: '已打印',
    completed: '已完成',
    exception: '异常'
  }
  return map[status] || status
}

export function getOrderStatusClass(status: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    pending: 'badge-gray',
    weighing: 'badge-info',
    locked: 'badge-warning',
    printed: 'badge-success',
    completed: 'badge-success',
    exception: 'badge-danger'
  }
  return map[status] || 'badge-gray'
}

export function getPrintStatusText(status: PrintStatus): string {
  const map: Record<PrintStatus, string> = {
    pending: '待打印',
    printing: '打印中',
    printed: '已打印',
    failed: '打印失败'
  }
  return map[status] || status
}

export function getPrintStatusClass(status: PrintStatus): string {
  const map: Record<PrintStatus, string> = {
    pending: 'badge-gray',
    printing: 'badge-info',
    printed: 'badge-success',
    failed: 'badge-danger'
  }
  return map[status] || 'badge-gray'
}

export function todayDateString(): string {
  return new Date().toISOString().split('T')[0]
}

export function formatNumber(num: number, decimals: number = 2): string {
  return num.toFixed(decimals)
}
