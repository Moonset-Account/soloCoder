import type { APIRoute } from 'astro';
import { getAllStudents, searchStudents, createStudent, getStudentById } from '../../utils/database';
import { jsonResponse, errorResponse, successResponse } from '../../utils/response';

export const GET: APIRoute = ({ request }) => {
  try {
    const url = new URL(request.url);
    const query = url.searchParams.get('q');
    const id = url.searchParams.get('id');

    if (id) {
      const student = getStudentById(Number(id));
      if (!student) {
        return errorResponse('学员不存在', 404);
      }
      return jsonResponse({ data: student });
    }

    const students = query ? searchStudents(query) : getAllStudents();
    return jsonResponse({ data: students });
  } catch (error) {
    console.error('Error fetching students:', error);
    return errorResponse('获取学员列表失败', 500);
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    
    if (!body.name || !body.phone || !body.totalClasses) {
      return errorResponse('请填写姓名、电话和课时数', 400);
    }

    if (body.totalClasses <= 0) {
      return errorResponse('课时数必须大于0', 400);
    }

    const id = createStudent({
      name: body.name.trim(),
      phone: body.phone.trim(),
      birthDate: body.birthDate,
      totalClasses: Number(body.totalClasses)
    });

    return successResponse({ id }, '学员创建成功');
  } catch (error) {
    console.error('Error creating student:', error);
    return errorResponse('创建学员失败', 500);
  }
};
