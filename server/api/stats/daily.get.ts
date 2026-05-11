import { requireAuth } from '~/server/utils/auth'
import { getDailyStats } from '~/server/utils/repository'

export default defineEventHandler(async (event) => {
  requireAuth(event)
  
  const query = getQuery(event)
  const date = query.date ? String(query.date) : undefined
  
  const stats = getDailyStats(date)
  
  return {
    success: true,
    data: stats
  }
})
