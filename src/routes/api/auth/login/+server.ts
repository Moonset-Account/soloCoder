import { json } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return json({ error: '请输入邮箱' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return json({ error: '用户不存在' }, { status: 404 });
    }

    cookies.set('user_id', user.id, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7
    });

    return json({ user });
  } catch (error) {
    console.error('Login error:', error);
    return json({ error: '登录失败' }, { status: 500 });
  }
};
