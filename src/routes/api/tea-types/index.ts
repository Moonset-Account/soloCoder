import { type RequestHandler } from '@builder.io/qwik-city';
import { getDb, initDb } from '../../../lib/db';

export const onGet: RequestHandler = async ({ json }) => {
  initDb();
  const db = getDb();
  
  const teaTypes = db.prepare('SELECT * FROM tea_types ORDER BY name').all();
  
  json(200, { success: true, data: teaTypes });
};
