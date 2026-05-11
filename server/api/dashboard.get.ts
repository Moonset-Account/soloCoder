import { db } from '../utils/database'

export default defineEventHandler((event) => {
  try {
    const totalProducts = (db.prepare('SELECT COUNT(*) as total FROM products').get() as any).total
    
    const totalBatches = (db.prepare('SELECT COUNT(*) as total FROM batches').get() as any).total
    
    const totalInventory = (db.prepare('SELECT COALESCE(SUM(quantity), 0) as total FROM inventory').get() as any).total
    
    const batchStatusStats = db.prepare(`
      SELECT status, COUNT(*) as count FROM batches GROUP BY status
    `).all()

    const productCategoryStats = db.prepare(`
      SELECT category, COUNT(*) as count FROM products GROUP BY category
    `).all()

    const inventoryByProduct = db.prepare(`
      SELECT p.id, p.sku, p.name, p.category, p.unit,
             p.safety_stock, p.max_stock,
             COALESCE(SUM(i.quantity), 0) as current_stock
      FROM products p
      LEFT JOIN inventory i ON p.id = i.product_id
      GROUP BY p.id
      ORDER BY current_stock DESC
    `).all()

    const recentBatches = db.prepare(`
      SELECT b.*, p.sku, p.name as product_name
      FROM batches b
      JOIN products p ON b.product_id = p.id
      ORDER BY b.id DESC
      LIMIT 10
    `).all()

    const recentRecords = db.prepare(`
      SELECT ir.*, p.sku, p.name as product_name, p.unit, b.batch_no
      FROM inventory_records ir
      JOIN products p ON ir.product_id = p.id
      LEFT JOIN batches b ON ir.batch_id = b.id
      ORDER BY ir.id DESC
      LIMIT 10
    `).all()

    return { 
      success: true, 
      data: {
        totalProducts,
        totalBatches,
        totalInventory,
        batchStatusStats,
        productCategoryStats,
        inventoryByProduct,
        recentBatches,
        recentRecords
      }
    }
  } catch (error) {
    return { success: false, message: '获取仪表盘数据失败' }
  }
})
