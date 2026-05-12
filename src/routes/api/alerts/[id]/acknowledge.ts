import { type RequestHandler } from '@builder.io/qwik-city';
import { getDb, initDb } from '../../../../lib/db';

export const onPost: RequestHandler = async ({ json, params, request }) => {
  initDb();
  const db = getDb();
  
  try {
    const body = await request.json();
    const { acknowledgedBy } = body;
    
    db.prepare(`
      UPDATE alerts 
      SET acknowledged = 1, acknowledged_by = ?, acknowledged_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(acknowledgedBy || '系统', parseInt(params.id));
    
    json(200, { success: true });
  } catch (error: any) {
    json(500, { success: false, error: error.message });
  }
};
