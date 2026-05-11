import { requireAuth } from '~/server/utils/auth'
import { getProductSpecs } from '~/server/utils/repository'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const activeOnly = query.active === 'true'
  
  requireAuth(event)
  
  const specs = getProductSpecs({ activeOnly })
  
  return {
    success: true,
    data: specs
  }
})
