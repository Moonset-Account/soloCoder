import { getDatabase } from '~/server/utils/database'

export default defineEventHandler(() => {
  const db = getDatabase()

  const totalSamples = db.prepare('SELECT COUNT(*) as count FROM samples').get() as { count: number }
  
  const statusStats = db.prepare(`
    SELECT status, COUNT(*) as count 
    FROM samples 
    GROUP BY status
  `).all() as Array<{ status: string; count: number }>

  const priorityStats = db.prepare(`
    SELECT priority, COUNT(*) as count 
    FROM samples 
    GROUP BY priority
  `).all() as Array<{ priority: string; count: number }>

  const overdueSamples = db.prepare(`
    SELECT COUNT(*) as count 
    FROM samples s
    JOIN shipments sh ON s.id = sh.sample_id
    WHERE s.status IN ('shipped', 'in_transit')
    AND sh.expected_delivery_date < DATE('now')
    AND sh.actual_delivery_date IS NULL
  `).get() as { count: number }

  const pendingReview = db.prepare(`
    SELECT COUNT(*) as count FROM samples WHERE status = 'review'
  `).get() as { count: number }

  const pendingShip = db.prepare(`
    SELECT COUNT(*) as count FROM samples WHERE status = 'pending'
  `).get() as { count: number }

  const inTransit = db.prepare(`
    SELECT COUNT(*) as count FROM samples WHERE status IN ('shipped', 'in_transit')
  `).get() as { count: number }

  const countryStats = db.prepare(`
    SELECT country, COUNT(*) as count 
    FROM samples 
    GROUP BY country
    ORDER BY count DESC
    LIMIT 10
  `).all() as Array<{ country: string; count: number }>

  const monthlyTrend = db.prepare(`
    SELECT 
      strftime('%Y-%m', created_at) as month,
      COUNT(*) as count
    FROM samples
    WHERE created_at >= DATE('now', '-6 months')
    GROUP BY strftime('%Y-%m', created_at)
    ORDER BY month
  `).all() as Array<{ month: string; count: number }>

  return {
    success: true,
    data: {
      total: totalSamples.count,
      pendingShip: pendingShip.count,
      inTransit: inTransit.count,
      overdue: overdueSamples.count,
      pendingReview: pendingReview.count,
      byStatus: statusStats.reduce((acc, item) => {
        acc[item.status] = item.count
        return acc
      }, {} as Record<string, number>),
      byPriority: priorityStats.reduce((acc, item) => {
        acc[item.priority] = item.count
        return acc
      }, {} as Record<string, number>),
      byCountry: countryStats,
      monthlyTrend
    }
  }
})
