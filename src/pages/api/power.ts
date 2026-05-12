import type { APIRoute } from 'astro';
import { db } from '../../lib/db';

export const GET: APIRoute = async ({ request }) => {
  try {
    const url = new URL(request.url);
    const seatId = url.searchParams.get('seatId');

    let sql = `
      SELECT pc.*, s.name as seat_name
      FROM power_controls pc
      JOIN seats s ON pc.seat_id = s.id
    `;

    const params: (string | number)[] = [];

    if (seatId) {
      sql += ' WHERE pc.seat_id = ?';
      params.push(Number(seatId));
    }

    sql += ' ORDER BY pc.controlled_at DESC';

    const powerControls = db.prepare(sql).all(...params);

    return new Response(
      JSON.stringify({
        success: true,
        data: powerControls,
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
        error: '获取电源状态失败',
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

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { seatId, isOn, controlledBy, reservationId } = body;

    if (seatId === undefined || isOn === undefined) {
      return new Response(
        JSON.stringify({
          success: false,
          error: '缺少必要参数',
        }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    }

    db
      .prepare(
        `
        INSERT INTO power_controls (seat_id, reservation_id, is_on, controlled_by)
        VALUES (?, ?, ?, ?)
      `
      )
      .run(
        Number(seatId),
        reservationId ? Number(reservationId) : null,
        isOn ? 1 : 0,
        controlledBy ? Number(controlledBy) : null
      );

    return new Response(
      JSON.stringify({
        success: true,
        message: `电源已${isOn ? '开启' : '关闭'}`,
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
        error: '电源控制失败',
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
