import type { APIRoute } from 'astro';
import { getAttendanceStats } from '../../utils/database';
import { jsonResponse, errorResponse } from '../../utils/response';

export const GET: APIRoute = ({ request }) => {
  try {
    const url = new URL(request.url);
    const date = url.searchParams.get('date');

    if (!date) {
      return errorResponse('请提供日期参数', 400);
    }

    const stats = getAttendanceStats(date);
    return jsonResponse({ data: stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return errorResponse('获取统计数据失败', 500);
  }
};
