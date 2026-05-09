import type { APIRoute } from 'astro';
import { enrollStudent, cancelEnrollment } from '../../utils/database';
import { successResponse, errorResponse } from '../../utils/response';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    
    if (!body.studentId || !body.courseId) {
      return errorResponse('请提供学员ID和课程ID', 400);
    }

    const result = enrollStudent(Number(body.studentId), Number(body.courseId));
    
    if (!result.success) {
      return errorResponse(result.message, 400);
    }

    return successResponse(null, result.message);
  } catch (error) {
    console.error('Error enrolling student:', error);
    return errorResponse('报名失败', 500);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    
    if (!body.studentId || !body.courseId) {
      return errorResponse('请提供学员ID和课程ID', 400);
    }

    const result = cancelEnrollment(Number(body.studentId), Number(body.courseId));
    
    if (!result.success) {
      return errorResponse(result.message, 400);
    }

    return successResponse(null, result.message);
  } catch (error) {
    console.error('Error canceling enrollment:', error);
    return errorResponse('取消报名失败', 500);
  }
};
