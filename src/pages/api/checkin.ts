import type { APIRoute } from 'astro';
import { updateAttendanceStatus } from '../../utils/database';
import { successResponse, errorResponse } from '../../utils/response';
import type { AttendanceStatus } from '../../types';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    
    if (!body.attendanceId || !body.status) {
      return errorResponse('请提供签到记录ID和状态', 400);
    }

    const validStatuses: AttendanceStatus[] = ['scheduled', 'checked_in', 'absent', 'cancelled', 'makeup'];
    
    if (!validStatuses.includes(body.status as AttendanceStatus)) {
      return errorResponse('无效的状态值', 400);
    }

    const result = updateAttendanceStatus(
      Number(body.attendanceId),
      body.status as AttendanceStatus,
      body.notes
    );
    
    if (!result.success) {
      return errorResponse(result.message, 400);
    }

    return successResponse(null, result.message);
  } catch (error) {
    console.error('Error updating attendance:', error);
    return errorResponse('签到更新失败', 500);
  }
};
