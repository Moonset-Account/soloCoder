import type { APIRoute } from 'astro';
import { db } from '../../lib/db';
import {
  createReservation,
  updateReservationTime,
  checkTimeConflict,
  transitionReservationStatus,
} from '../../lib/reservation-service';
import type { Reservation } from '../../types';

export const GET: APIRoute = async ({ request }) => {
  try {
    const url = new URL(request.url);
    const date = url.searchParams.get('date');
    const seatId = url.searchParams.get('seatId');

    let sql = `
      SELECT r.*, s.name as seat_name, s.zone as seat_zone, u.name as user_name
      FROM reservations r
      JOIN seats s ON r.seat_id = s.id
      JOIN users u ON r.user_id = u.id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];

    if (date) {
      sql += ' AND r.date = ?';
      params.push(date);
    }

    if (seatId) {
      sql += ' AND r.seat_id = ?';
      params.push(Number(seatId));
    }

    sql += ' ORDER BY r.date, r.start_time';

    const reservations = db.prepare(sql).all(...params) as (Reservation & {
      seat_name?: string;
      seat_zone?: string;
      user_name?: string;
    })[];

    return new Response(
      JSON.stringify({
        success: true,
        data: reservations,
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
        error: '获取预约列表失败',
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
    const { seatId, userId, date, startTime, endTime } = body;

    if (!seatId || !userId || !date || !startTime || !endTime) {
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

    const result = createReservation(Number(seatId), Number(userId), date, startTime, endTime);

    if (!result.success) {
      return new Response(
        JSON.stringify({
          success: false,
          error: result.error,
        }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: { reservationId: result.reservationId },
        message: '预约创建成功',
      }),
      {
        status: 201,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: '创建预约失败',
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

export const PUT: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { reservationId, startTime, endTime, status } = body;

    if (!reservationId) {
      return new Response(
        JSON.stringify({
          success: false,
          error: '缺少预约ID',
        }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
    }

    if (startTime && endTime) {
      const result = updateReservationTime(Number(reservationId), startTime, endTime);
      if (!result.success) {
        return new Response(
          JSON.stringify({
            success: false,
            error: result.error,
          }),
          {
            status: 400,
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );
      }
    }

    if (status) {
      const result = transitionReservationStatus(Number(reservationId), status);
      if (!result.success) {
        return new Response(
          JSON.stringify({
            success: false,
            error: result.error,
          }),
          {
            status: 400,
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: '预约更新成功',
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
        error: '更新预约失败',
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
