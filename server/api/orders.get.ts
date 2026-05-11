import { requireAuth } from '~/server/utils/auth'
import { listOrders } from '~/server/utils/repository'
import type { OrderStatus } from '~/types'

export default defineEventHandler(async (event) => {
  requireAuth(event)
  
  const query = getQuery(event)
  
  const page = query.page ? Number(query.page) : 1
  const pageSize = query.pageSize ? Number(query.pageSize) : 20
  
  let status: OrderStatus | OrderStatus[] | undefined
  
  if (query.status) {
    const statusStr = String(query.status)
    if (statusStr.includes(',')) {
      status = statusStr.split(',') as OrderStatus[]
    } else {
      status = statusStr as OrderStatus
    }
  }
  
  const result = listOrders({
    status,
    dateFrom: query.dateFrom ? String(query.dateFrom) : undefined,
    dateTo: query.dateTo ? String(query.dateTo) : undefined,
    search: query.search ? String(query.search) : undefined,
    sortBy: query.sortBy ? String(query.sortBy) : 'created_at',
    sortOrder: query.sortOrder === 'asc' ? 'asc' : 'desc',
    page,
    pageSize
  })
  
  return {
    success: true,
    data: {
      items: result.items,
      total: result.total,
      page,
      pageSize,
      totalPages: Math.ceil(result.total / pageSize)
    }
  }
})
