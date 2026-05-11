import { db } from '../utils/database'

export default defineEventHandler((event) => {
  try {
    const alerts = []

    const lowStockProducts = db.prepare(`
      SELECT * FROM (
        SELECT p.*, 
               (SELECT COALESCE(SUM(quantity), 0) FROM inventory WHERE product_id = p.id) as current_stock
        FROM products p
      )
      WHERE current_stock < safety_stock
      ORDER BY current_stock ASC
    `).all()

    const abnormalBatches = db.prepare(`
      SELECT b.*, p.sku, p.name as product_name
      FROM batches b
      JOIN products p ON b.product_id = p.id
      WHERE b.status IN ('abnormal', 'delayed')
      ORDER BY b.updated_at DESC
    `).all()

    const highDefectiveBatches = db.prepare(`
      SELECT b.*, p.sku, p.name as product_name,
             (b.defective_quantity * 100.0 / b.quantity) as defective_rate
      FROM batches b
      JOIN products p ON b.product_id = p.id
      WHERE b.defective_quantity > 0
      AND (b.defective_quantity * 100.0 / b.quantity) > 2
      ORDER BY defective_rate DESC
    `).all()

    const overdueBatches = db.prepare(`
      SELECT b.*, p.sku, p.name as product_name
      FROM batches b
      JOIN products p ON b.product_id = p.id
      WHERE b.status NOT IN ('received', 'cancelled')
      AND b.expected_arrival < DATE('now')
      ORDER BY b.expected_arrival ASC
    `).all()

    return { 
      success: true, 
      data: {
        lowStock: lowStockProducts,
        abnormalBatches,
        highDefective: highDefectiveBatches,
        overdueBatches
      }
    }
  } catch (error) {
    return { success: false, message: '获取预警信息失败' }
  }
})
