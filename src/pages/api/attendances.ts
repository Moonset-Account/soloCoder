import type { APIRoute } from 'astro';
import { getAttendancesByCourse, getAttendancesByStudent } from '../../utils/database';
import { jsonResponse, errorResponse } from '../../utils/response';

export const GET: APIRoute = ({ request }) => {
  try {
    const url = new URL(request.url);
    const courseId = url.searchParams.get('courseId');
    const studentId = url.searchParams.get('studentId');

    if (courseId) {
      const attendances = getAttendancesByCourse(Number(courseId));
      return jsonResponse({ data: attendances });
    }

    if (studentId) {
      const attendances = getAttendancesByStudent(Number(studentId));
      return jsonResponse({ data: attendances });
    }

    return errorResponse('请提供 courseId 或 studentId 参数', 400);
  } catch (error) {
    console.error('Error fetching attendances:', error);
    return errorResponse('获取签到记录失败', 500);
  }
};
