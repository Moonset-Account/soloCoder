export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

export function formatDateTime(dateStr: string | undefined | null): string {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export function generateSampleCode(): string {
  const year = new Date().getFullYear()
  const random = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `SMP-${year}-${random}`
}

export function calculateDaysBetween(startStr: string, endStr?: string | null): number {
  const start = new Date(startStr)
  const end = endStr ? new Date(endStr) : new Date()
  const diffTime = Math.abs(end.getTime() - start.getTime())
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}

export function isOverdue(expectedDate: string | undefined | null): boolean {
  if (!expectedDate) return false
  const expected = new Date(expectedDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return expected < today
}

export function getOverdueDays(expectedDate: string | undefined | null): number {
  if (!expectedDate) return 0
  const expected = new Date(expectedDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffTime = today.getTime() - expected.getTime()
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}

export function formatCurrency(value: number | undefined | null, currency: string = 'USD'): string {
  if (value === undefined || value === null) return '-'
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: currency
  }).format(value)
}

export function formatWeight(value: number | undefined | null): string {
  if (value === undefined || value === null) return '-'
  return `${value} KG`
}

export function truncateText(text: string, maxLength: number = 50): string {
  if (text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

export function debounce<T extends (...args: unknown[]) => void>(fn: T, delay: number): T {
  let timeoutId: ReturnType<typeof setTimeout>
  return ((...args: unknown[]) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => fn(...args), delay)
  }) as T
}

export function validateRequired(value: string | undefined | null): string | null {
  if (!value || value.trim() === '') {
    return '此项为必填项'
  }
  return null
}

export function validateNumber(value: string | undefined | null, min?: number, max?: number): string | null {
  if (!value) return null
  const num = parseFloat(value)
  if (isNaN(num)) return '请输入有效的数字'
  if (min !== undefined && num < min) return `数值不能小于 ${min}`
  if (max !== undefined && num > max) return `数值不能大于 ${max}`
  return null
}

export function validateDateRange(startDate: string, endDate: string): string | null {
  if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
    return '开始日期不能晚于结束日期'
  }
  return null
}
