import { requireAuth } from '~/server/utils/auth'
import { getOrderById } from '~/server/utils/repository'

export default defineEventHandler(async (event) => {
  requireAuth(event)
  
  const id = Number(getRouterParam(event, 'id'))
  
  if (!id || isNaN(id)) {
    throw createError({
      statusCode: 400,
      message: '无效的订单ID'
    })
  }
  
  const order = getOrderById(id)
  
  if (!order) {
    throw createError({
      statusCode: 404,
      message: '订单不存在'
    })
  }
  
  return {
    success: true,
    data: order
  }
})
