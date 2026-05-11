import { db } from '../utils/database'

export default defineEventHandler((event) => {
  try {
    const totalCost = (db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total FROM cost_records
    `).get() as any).total

    const costByType = db.prepare(`
      SELECT type, COALESCE(SUM(amount), 0) as total
      FROM cost_records
      GROUP BY type
      ORDER BY total DESC
    `).all()

    const costByBatch = db.prepare(`
      SELECT cr.batch_id, b.batch_no, p.sku, p.name as product_name,
             COALESCE(SUM(cr.amount), 0) as total
      FROM cost_records cr
      JOIN batches b ON cr.batch_id = b.id
      JOIN products p ON b.product_id = p.id
      GROUP BY cr.batch_id
      ORDER BY total DESC
    `).all()

    const defectiveCost = db.prepare(`
      SELECT b.batch_no, p.sku, p.name as product_name,
             b.defective_quantity, p.unit_cost,
             (b.defective_quantity * p.unit_cost) as cost
      FROM batches b
      JOIN products p ON b.product_id = p.id
      WHERE b.defective_quantity > 0
      ORDER BY cost DESC
    `).all()

    return { 
      success: true, 
      data: {
        totalCost,
        costByType,
        costByBatch,
        defectiveCost
      }
    }
  } catch (error) {
    return { success: false, message: '获取成本统计失败' }
  }
})
