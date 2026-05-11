import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ cookies }) => {
  try {
    cookies.delete('user_id', { path: '/' });
    return json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return json({ error: '登出失败' }, { status: 500 });
  }
};
