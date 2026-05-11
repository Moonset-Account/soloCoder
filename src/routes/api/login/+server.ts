import { json, type RequestHandler } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { hashPassword } from '$lib/utils';

export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    const { username, password } = await request.json();
    
    if (!username || !password) {
      return json(
        { success: false, error: '请输入用户名和密码' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        username,
        password: hashPassword(password),
        isActive: true
      }
    });

    if (!user) {
      return json(
        { success: false, error: '用户名或密码错误' },
        { status: 401 }
      );
    }

    cookies.set('session', user.id, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7
    });

    return json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return json(
      { success: false, error: '登录失败，请稍后重试' },
      { status: 500 }
    );
  }
};
