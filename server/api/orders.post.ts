import { requireAuth } from '~/server/utils/auth'
import { createOrder, getProductSpecById, calculateOrderValues } from '~/server/utils/repository'

export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  const body = await readBody(event)
  
  if (!body.specId) {
    throw createError({
      statusCode: 400,
      message: '请选择产品规格'
    })
  }
  
  if (body.totalWeight === undefined || body.totalWeight <= 0) {
    throw createError({
      statusCode: 400,
      message: '总重量必须大于0'
    })
  }
  
  const spec = getProductSpecById(body.specId)
  
  if (!spec) {
    throw createError({
      statusCode: 404,
      message: '产品规格不存在'
    })
  }
  
  const actualCount = body.actualCount ? Number(body.actualCount) : undefined
  if (actualCount !== undefined && actualCount <= 0) {
    throw createError({
      statusCode: 400,
      message: '实际件数必须大于0'
    })
  }
  
  const order = createOrder(
    spec,
    Number(body.totalWeight),
    actualCount,
    user.id,
    user.name
  )
  
  return {
    success: true,
    data: order
  }
})
