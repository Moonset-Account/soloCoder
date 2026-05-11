import { json, error } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { hasPermission, getUserFromCookie, isAdmin } from '$lib/auth';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    const session = await prisma.session.findUnique({
      where: { id: params.id },
      include: {
        member: true,
        user: true
      }
    });

    if (!session) {
      throw error(404, '课时记录不存在');
    }

    return json(session);
  } catch (e: any) {
    console.error('Get session error:', e);
    throw error(e.status || 500, e.message || '获取课时记录失败');
  }
};

export const PUT: RequestHandler = async ({ params, request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    const body = await request.json();
    const { status, startedAt, completedAt, ...rest } = body;

    const updateData: any = { ...rest };

    if (status) {
      updateData.status = status;

      if (status === 'IN_PROGRESS' && !startedAt) {
        updateData.startedAt = new Date();
      } else if (startedAt) {
        updateData.startedAt = new Date(startedAt);
      }

      if (status === 'COMPLETED' && !completedAt) {
        updateData.completedAt = new Date();

        const session = await prisma.session.findUnique({
          where: { id: params.id },
          select: { memberId: true, status: true }
        });

        if (session && session.status !== 'COMPLETED') {
          await prisma.member.update({
            where: { id: session.memberId },
            data: { usedSessions: { increment: 1 } }
          });
        }
      } else if (completedAt) {
        updateData.completedAt = new Date(completedAt);
      }
    }

    const session = await prisma.session.update({
      where: { id: params.id },
      data: updateData
    });

    return json(session);
  } catch (e: any) {
    console.error('Update session error:', e);
    throw error(e.status || 500, e.message || '更新课时记录失败');
  }
};

export const DELETE: RequestHandler = async ({ params, request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!user || !isAdmin(user.role)) {
      throw error(403, '仅管理员可删除课时记录');
    }

    await prisma.session.delete({
      where: { id: params.id }
    });

    return json({ success: true });
  } catch (e: any) {
    console.error('Delete session error:', e);
    throw error(e.status || 500, e.message || '删除课时记录失败');
  }
};
