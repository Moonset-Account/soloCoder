import { requireAuth } from '~/server/utils/auth'
import { listPrintTasks } from '~/server/utils/repository'
import type { PrintStatus } from '~/types'

export default defineEventHandler(async (event) => {
  requireAuth(event)
  
  const query = getQuery(event)
  
  const page = query.page ? Number(query.page) : 1
  const pageSize = query.pageSize ? Number(query.pageSize) : 20
  
  let status: PrintStatus | PrintStatus[] | undefined
  
  if (query.status) {
    const statusStr = String(query.status)
    if (statusStr.includes(',')) {
      status = statusStr.split(',') as PrintStatus[]
    } else {
      status = statusStr as PrintStatus
    }
  }
  
  const result = listPrintTasks({
    status,
    dateFrom: query.dateFrom ? String(query.dateFrom) : undefined,
    dateTo: query.dateTo ? String(query.dateTo) : undefined,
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
