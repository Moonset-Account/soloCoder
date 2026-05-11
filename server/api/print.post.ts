import { requireAuth } from '~/server/utils/auth'
import { getOrderById, createPrintTask, updateOrderStatus, updatePrintTaskStatus } from '~/server/utils/repository'

export default defineEventHandler(async (event) => {
  requireAuth(event)
  
  const body = await readBody(event)
  
  if (!body.orderId) {
    throw createError({
      statusCode: 400,
      message: '请指定订单ID'
    })
  }
  
  const order = getOrderById(body.orderId)
  
  if (!order) {
    throw createError({
      statusCode: 404,
      message: '订单不存在'
    })
  }
  
  if (order.status !== 'locked') {
    throw createError({
      statusCode: 400,
      message: '只能打印已锁定的订单'
    })
  }
  
  const printTask = createPrintTask(order.id, order.orderNo)
  
  updatePrintTaskStatus(printTask.id, 'printing')
  
  setTimeout(() => {
    updatePrintTaskStatus(printTask.id, 'printed')
    updateOrderStatus(order.id, 'printed')
  }, 1000)
  
  return {
    success: true,
    data: printTask,
    message: '打印任务已创建，正在打印...'
  }
})
