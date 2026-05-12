import { type RequestHandler } from '@builder.io/qwik-city';
import { getDb, initDb } from '../../../lib/db';

export const onGet: RequestHandler = async ({ json }) => {
  initDb();
  const db = getDb();
  
  const stocktakes = db.prepare(`
    SELECT 
      s.*,
      COUNT(si.id) as item_count
    FROM stocktakes s
    LEFT JOIN stocktake_items si ON s.id = si.stocktake_id
    GROUP BY s.id
    ORDER BY s.created_at DESC
  `).all();
  
  json(200, { success: true, data: stocktakes });
};

export const onPost: RequestHandler = async ({ json, request }) => {
  initDb();
  const db = getDb();
  
  try {
    const body = await request.json();
    const { performedBy, notes } = body;
    
    const stocktakeNumber = `ST-${Date.now()}`;
    
    const result = db.prepare(`
      INSERT INTO stocktakes (stocktake_number, performed_by, notes)
      VALUES (?, ?, ?)
    `).run(stocktakeNumber, performedBy || '系统', notes || '');
    
    const batches = db.prepare('SELECT id, quantity FROM batches').all();
    
    const insertItem = db.prepare(`
      INSERT INTO stocktake_items (stocktake_id, batch_id, expected_quantity, actual_quantity, difference)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    batches.forEach((batch: any) => {
      insertItem.run(result.lastInsertRowid, batch.id, batch.quantity, batch.quantity, 0);
    });
    
    json(200, { success: true, data: { id: result.lastInsertRowid, stocktakeNumber } });
  } catch (error: any) {
    json(500, { success: false, error: error.message });
  }
};
