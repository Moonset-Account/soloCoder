import type { APIRoute } from 'astro';
import { getCoursesByDate, createCourse, getCourseById } from '../../utils/database';
import { jsonResponse, errorResponse, successResponse } from '../../utils/response';

export const GET: APIRoute = ({ request }) => {
  try {
    const url = new URL(request.url);
    const date = url.searchParams.get('date');
    const id = url.searchParams.get('id');

    if (id) {
      const course = getCourseById(Number(id));
      if (!course) {
        return errorResponse('课程不存在', 404);
      }
      return jsonResponse({ data: course });
    }

    if (!date) {
      return errorResponse('请提供日期参数', 400);
    }

    const courses = getCoursesByDate(date);
    return jsonResponse({ data: courses });
  } catch (error) {
    console.error('Error fetching courses:', error);
    return errorResponse('获取课程列表失败', 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    
    if (!body.name || !body.instructor || !body.courseType || !body.capacity || !body.startTime || !body.date) {
      return errorResponse('请填写完整的课程信息', 400);
    }

    if (body.capacity <= 0) {
      return errorResponse('课程容量必须大于0', 400);
    }

    const id = createCourse({
      name: body.name.trim(),
      instructor: body.instructor.trim(),
      courseType: body.courseType,
      capacity: Number(body.capacity),
      startTime: body.startTime,
      date: body.date
    });

    return successResponse({ id }, '课程创建成功');
  } catch (error) {
    console.error('Error creating course:', error);
    return errorResponse('创建课程失败', 500);
  }
};
