import type { APIRoute } from 'astro';
import { db } from '../../lib/db';
import type { Seat } from '../../types';

export const GET: APIRoute = async () => {
  try {
    const seats = db
      .prepare(
        `
      SELECT s.*,
        (SELECT is_on FROM power_controls WHERE seat_id = s.id ORDER BY controlled_at DESC LIMIT 1) as power_status
      FROM seats s
      WHERE s.is_active = 1
      ORDER BY s.name
    `
      )
      .all() as (Seat & { power_status?: number })[];

    return new Response(
      JSON.stringify({
        success: true,
        data: seats,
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
        error: '获取座位列表失败',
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
