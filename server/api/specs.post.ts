import { requireAuth } from '~/server/utils/auth'
import { createProductSpec } from '~/server/utils/repository'

export default defineEventHandler(async (event) => {
  requireAuth(event, ['admin'])
  
  const body = await readBody(event)
  
  if (!body.name || !body.variety || !body.specName) {
    throw createError({
      statusCode: 400,
      message: '名称、品种、规格名为必填项'
    })
  }
  
  if (!body.unitWeight || body.unitWeight <= 0) {
    throw createError({
      statusCode: 400,
      message: '单件重量必须大于0'
    })
  }
  
  if (!body.packageCount || body.packageCount <= 0) {
    throw createError({
      statusCode: 400,
      message: '每箱数量必须大于0'
    })
  }
  
  if (body.unitPrice === undefined || body.unitPrice < 0) {
    throw createError({
      statusCode: 400,
      message: '单价不能为负数'
    })
  }
  
  const spec = createProductSpec({
    name: body.name,
    variety: body.variety,
    specName: body.specName,
    unitWeight: body.unitWeight,
    packageCount: body.packageCount,
    unitPrice: body.unitPrice,
    description: body.description || '',
    isActive: body.isActive !== false
  })
  
  return {
    success: true,
    data: spec
  }
})
