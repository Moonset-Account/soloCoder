import type { APIRoute } from 'astro';
import { checkTimeConflict } from '../../lib/reservation-service';

export const GET: APIRoute = async ({ request }) => {
  try {
    const url = new URL(request.url);
    const seatId = url.searchParams.get('seatId');
    const date = url.searchParams.get('date');
    const startTime = url.searchParams.get('startTime');
    const endTime = url.searchParams.get('endTime');
    const excludeReservationId = url.searchParams.get('excludeReservationId');

    if (!seatId || !date || !startTime || !endTime) {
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

    const conflict = checkTimeConflict(
      Number(seatId),
      date,
      startTime,
      endTime,
      excludeReservationId ? Number(excludeReservationId) : undefined
    );

    return new Response(
      JSON.stringify({
        success: true,
        data: conflict,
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
        error: '冲突检测失败',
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
