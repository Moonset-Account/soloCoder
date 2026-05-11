import { json, type RequestHandler } from '@sveltejs/kit';

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.user) {
    return json(
      { success: false, error: '未登录' },
      { status: 401 }
    );
  }

  return json({
    success: true,
    data: locals.user
  });
};
