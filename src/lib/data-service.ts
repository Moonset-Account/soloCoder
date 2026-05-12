import { getDb, initDb } from './db';

export async function getBatches(filters?: { status?: string; locationId?: string; teaTypeId?: string }) {
  initDb();
  const db = getDb();
  
  let sql = `
    SELECT 
      b.*,
      tt.name as tea_type_name,
      tt.category as tea_category,
      sl.name as location_name,
      sl.zone as location_zone,
      sl.current_humidity
    FROM batches b
    JOIN tea_types tt ON b.tea_type_id = tt.id
    JOIN storage_locations sl ON b.location_id = sl.id
    WHERE 1=1
  `;
  
  const params: any[] = [];
  
  if (filters?.status) {
    sql += ' AND b.status = ?';
    params.push(filters.status);
  }
  
  if (filters?.locationId) {
    sql += ' AND b.location_id = ?';
    params.push(parseInt(filters.locationId));
  }
  
  if (filters?.teaTypeId) {
    sql += ' AND b.tea_type_id = ?';
    params.push(parseInt(filters.teaTypeId));
  }
  
  sql += ' ORDER BY b.created_at DESC';
  
  return db.prepare(sql).all(...params);
}

export async function getAlerts() {
  initDb();
  const db = getDb();
  
  const sql = `
    SELECT 
      a.*,
      b.batch_number,
      tt.name as tea_type_name,
      sl.name as location_name
    FROM alerts a
    JOIN batches b ON a.batch_id = b.id
    JOIN tea_types tt ON b.tea_type_id = tt.id
    JOIN storage_locations sl ON a.location_id = sl.id
    ORDER BY a.created_at DESC
  `;
  
  return db.prepare(sql).all();
}

export async function getInventoryChanges(limit = 50, batchId?: string) {
  initDb();
  const db = getDb();
  
  let sql = `
    SELECT 
      ic.*,
      b.batch_number,
      tt.name as tea_type_name
    FROM inventory_changes ic
    JOIN batches b ON ic.batch_id = b.id
    JOIN tea_types tt ON b.tea_type_id = tt.id
    WHERE 1=1
  `;
  
  const params: any[] = [];
  
  if (batchId) {
    sql += ' AND ic.batch_id = ?';
    params.push(parseInt(batchId));
  }
  
  sql += ' ORDER BY ic.created_at DESC LIMIT ?';
  params.push(limit);
  
  return db.prepare(sql).all(...params);
}

export async function getStatistics() {
  initDb();
  const db = getDb();
  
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
  
  return {
    totalBatches: totalBatches.count,
    totalQuantity: totalQuantity.total,
    statusStats,
    alertStats,
    lossStats,
    categoryStats,
    locationHumidityStats,
    replenishmentSuggestions,
  };
}

export async function getHumidityReadings(days = 7, locationId?: string) {
  initDb();
  const db = getDb();
  
  let sql = `
    SELECT *
    FROM humidity_readings
    WHERE 1=1
  `;
  
  const params: any[] = [];
  
  if (locationId) {
    sql += ' AND location_id = ?';
    params.push(parseInt(locationId));
  }
  
  sql += " AND julianday('now') - julianday(reading_time) <= ?";
  params.push(days);
  
  sql += ' ORDER BY reading_time ASC';
  
  return db.prepare(sql).all(...params);
}

export async function getTeaTypes() {
  initDb();
  const db = getDb();
  return db.prepare('SELECT * FROM tea_types ORDER BY name').all();
}

export async function getLocations() {
  initDb();
  const db = getDb();
  return db.prepare('SELECT * FROM storage_locations ORDER BY name').all();
}

export async function createBatch(data: any) {
  initDb();
  const db = getDb();
  
  const result = db.prepare(`
    INSERT INTO batches (batch_number, tea_type_id, location_id, quantity, production_date, expiry_date, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, 'normal', ?)
  `).run(
    data.batchNumber,
    parseInt(data.teaTypeId),
    parseInt(data.locationId),
    parseInt(data.quantity),
    data.productionDate,
    data.expiryDate,
    data.notes || ''
  );
  
  db.prepare(`
    INSERT INTO inventory_changes (batch_id, change_type, quantity_change, previous_quantity, new_quantity, reason, performed_by, notes)
    VALUES (?, '入库', ?, 0, ?, '新茶入库', '系统', ?)
  `).run(result.lastInsertRowid, parseInt(data.quantity), parseInt(data.quantity), data.notes || '');
  
  return { id: result.lastInsertRowid };
}

export async function acknowledgeAlert(alertId: number, acknowledgedBy: string) {
  initDb();
  const db = getDb();
  
  db.prepare(`
    UPDATE alerts 
    SET acknowledged = 1, acknowledged_by = ?, acknowledged_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(acknowledgedBy, alertId);
  
  return true;
}

export async function createInventoryChange(data: any) {
  initDb();
  const db = getDb();
  
  const batch = db.prepare('SELECT quantity FROM batches WHERE id = ?').get(parseInt(data.batchId)) as { quantity: number };
  
  if (!batch) {
    throw new Error('批次不存在');
  }
  
  const quantityChange = parseInt(data.quantityChange);
  const newQuantity = batch.quantity + quantityChange;
  
  db.prepare('UPDATE batches SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newQuantity, parseInt(data.batchId));
  
  const result = db.prepare(`
    INSERT INTO inventory_changes (batch_id, change_type, quantity_change, previous_quantity, new_quantity, reason, performed_by, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    parseInt(data.batchId),
    data.changeType,
    quantityChange,
    batch.quantity,
    newQuantity,
    data.reason || data.changeType,
    data.performedBy || '系统',
    data.notes || ''
  );
  
  return { id: result.lastInsertRowid, newQuantity };
}

export async function createStocktake(performedBy: string) {
  initDb();
  const db = getDb();
  
  const stocktakeNumber = `ST-${Date.now()}`;
  
  const result = db.prepare(`
    INSERT INTO stocktakes (stocktake_number, performed_by)
    VALUES (?, ?)
  `).run(stocktakeNumber, performedBy);
  
  const batches = db.prepare('SELECT id, quantity FROM batches').all() as any[];
  
  const insertItem = db.prepare(`
    INSERT INTO stocktake_items (stocktake_id, batch_id, expected_quantity, actual_quantity, difference)
    VALUES (?, ?, ?, ?, ?)
  `);
  
  batches.forEach((batch: any) => {
    insertItem.run(result.lastInsertRowid, batch.id, batch.quantity, batch.quantity, 0);
  });
  
  return { id: result.lastInsertRowid, stocktakeNumber };
}
