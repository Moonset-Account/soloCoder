import { db } from '../../utils/database'

export default defineEventHandler((event) => {
  try {
    const id = getRouterParam(event, 'id')
    
    const batch = db.prepare(`
      SELECT b.*, p.sku, p.name as product_name, p.category, p.unit, p.unit_cost
      FROM batches b
      JOIN products p ON b.product_id = p.id
      WHERE b.id = ?
    `).get(id) as any

    if (!batch) {
      return { success: false, message: '批次不存在' }
    }

    const nodes = db.prepare(`
      SELECT * FROM logistics_nodes WHERE batch_id = ? ORDER BY id
    `).all(id)

    const costs = db.prepare(`
      SELECT * FROM cost_records WHERE batch_id = ?
    `).all(id)

    return { 
      success: true, 
      data: {
        ...batch,
        nodes,
        costs
      }
    }
  } catch (error) {
    return { success: false, message: '获取批次详情失败' }
  }
})
