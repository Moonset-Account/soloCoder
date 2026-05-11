import { requireAuth } from '~/server/utils/auth'
import { batchUpdateOrdersStatus } from '~/server/utils/repository'
import type { OrderStatus } from '~/types'

export default defineEventHandler(async (event) => {
  requireAuth(event, ['admin'])
  
  const body = await readBody(event)
  
  if (!body.ids || !Array.isArray(body.ids) || body.ids.length === 0) {
    throw createError({
      statusCode: 400,
      message: '请选择要操作的订单'
    })
  }
  
  const validStatuses: OrderStatus[] = ['locked', 'completed', 'exception']
  
  if (!validStatuses.includes(body.status)) {
    throw createError({
      statusCode: 400,
      message: '无效的状态值'
    })
  }
  
  const affectedCount = batchUpdateOrdersStatus(body.ids, body.status)
  
  return {
    success: true,
    data: {
      affectedCount
    },
    message: `成功更新 ${affectedCount} 条订单`
  }
})
