import type { APIRoute } from 'astro';
import { db } from '../../lib/db';

export const GET: APIRoute = async () => {
  try {
    const users = db
      .prepare('SELECT id, name, email, role, created_at FROM users ORDER BY name')
      .all();

    return new Response(
      JSON.stringify({
        success: true,
        data: users,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: '获取用户列表失败',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
};
