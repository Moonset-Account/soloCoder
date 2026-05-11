import { requireAuth } from '~/server/utils/auth'
import { getOrderById, updateOrderStatus } from '~/server/utils/repository'
import type { OrderStatus } from '~/types'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody(event)
  
  if (!id || isNaN(id)) {
    throw createError({
      statusCode: 400,
      message: '无效的订单ID'
    })
  }
  
  const validStatuses: OrderStatus[] = ['pending', 'weighing', 'locked', 'printed', 'completed', 'exception']
  
  if (!validStatuses.includes(body.status)) {
    throw createError({
      statusCode: 400,
      message: '无效的状态值'
    })
  }
  
  if (body.status === 'exception' && !body.reason) {
    throw createError({
      statusCode: 400,
      message: '异常单必须填写异常原因'
    })
  }
  
  const order = getOrderById(id)
  
  if (!order) {
    throw createError({
      statusCode: 404,
      message: '订单不存在'
    })
  }
  
  const updatedOrder = updateOrderStatus(id, body.status, body.reason)
  
  return {
    success: true,
    data: updatedOrder
  }
})
