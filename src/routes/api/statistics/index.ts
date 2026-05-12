import { type RequestHandler } from '@builder.io/qwik-city';
import { getDb, initDb } from '../../../lib/db';

export const onGet: RequestHandler = async ({ json, query }) => {
  initDb();
  const db = getDb();
  
  const startDate = query.get('startDate');
  const endDate = query.get('endDate');
  
  const totalBatches = db.prepare('SELECT COUNT(*) as count FROM batches').get() as { count: number };
  const totalQuantity = db.prepare('SELECT SUM(quantity) as total FROM batches').get() as { total: number };
  
  const statusStats = db.prepare(`
    SELECT status, COUNT(*) as count, SUM(quantity) as total_quantity
    FROM batches
    GROUP BY status
  `).all();
  
  const alertStats = db.prepare(`
    SELECT severity, COUNT(*) as count
    FROM alerts
    WHERE acknowledged = 0
    GROUP BY severity
  `).all();
  
  const lossStats = db.prepare(`
    SELECT 
      SUM(ABS(quantity_change)) as total_loss_quantity,
      SUM(ABS(quantity_change) * tt.unit_cost) as total_loss_value
    FROM inventory_changes ic
    JOIN batches b ON ic.batch_id = b.id
    JOIN tea_types tt ON b.tea_type_id = tt.id
    WHERE ic.change_type = '损耗'
  `).get();
  
  const categoryStats = db.prepare(`
    SELECT 
      tt.category,
      COUNT(*) as batch_count,
      SUM(b.quantity) as total_quantity,
      SUM(b.quantity * tt.unit_cost) as total_value
    FROM batches b
    JOIN tea_types tt ON b.tea_type_id = tt.id
    GROUP BY tt.category
  `).all();
  
  const locationHumidityStats = db.prepare(`
    SELECT 
      sl.id,
      sl.name,
      sl.zone,
      sl.current_humidity,
      COUNT(DISTINCT b.id) as batch_count,
      SUM(b.quantity) as total_quantity
    FROM storage_locations sl
    LEFT JOIN batches b ON sl.id = b.location_id
    GROUP BY sl.id
  `).all();
  
  const replenishmentSuggestions = db.prepare(`
    SELECT 
      b.id,
      b.batch_number,
      tt.name as tea_type_name,
      tt.category,
      b.quantity,
      b.expiry_date,
      sl.name as location_name,
      sl.current_humidity,
      tt.ideal_min_humidity,
      tt.ideal_max_humidity
    FROM batches b
    JOIN tea_types tt ON b.tea_type_id = tt.id
    JOIN storage_locations sl ON b.location_id = sl.id
    WHERE b.quantity < 50
       OR sl.current_humidity < tt.ideal_min_humidity - 5
       OR sl.current_humidity > tt.ideal_max_humidity + 5
       OR julianday(b.expiry_date) - julianday('now') < 180
    ORDER BY b.quantity ASC
  `).all();
  
  json(200, {
    success: true,
    data: {
      totalBatches: totalBatches.count,
      totalQuantity: totalQuantity.total,
      statusStats,
      alertStats,
      lossStats,
      categoryStats,
      locationHumidityStats,
      replenishmentSuggestions,
    }
  });
};
