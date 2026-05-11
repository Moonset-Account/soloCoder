import { getDatabase } from '~/server/utils/database'

export default defineEventHandler((event) => {
  const db = getDatabase()
  const query = getQuery(event)
  const { is_read, limit = 20 } = query

  let whereClause = ''
  const params: unknown[] = []

  if (is_read !== undefined) {
    whereClause = 'WHERE is_read = ?'
    params.push(is_read === 'true' ? 1 : 0)
  }

  const notifications = db.prepare(`
    SELECT n.*, s.sample_code, s.sample_name
    FROM notifications n
    LEFT JOIN samples s ON n.sample_id = s.id
    ${whereClause}
    ORDER BY n.created_at DESC
    LIMIT ?
  `).all(...params, parseInt(limit as string))

  const unreadCount = db.prepare(`
    SELECT COUNT(*) as count FROM notifications WHERE is_read = 0
  `).get() as { count: number }

  return {
    success: true,
    data: {
      items: notifications,
      unread_count: unreadCount.count
    }
  }
})
