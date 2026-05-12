import db from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')

  const nodes = db.prepare(`
    SELECT * FROM logistics_nodes
    WHERE shipment_id = ?
    ORDER BY happened_at ASC
  `).all(id)

  return {
    data: nodes,
  }
})
