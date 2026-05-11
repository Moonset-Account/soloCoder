import { json, error } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { hasPermission, getUserFromCookie } from '$lib/auth';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request, url }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    const memberId = url.searchParams.get('memberId');
    const status = url.searchParams.get('status');
    const startDate = url.searchParams.get('startDate');
    const endDate = url.searchParams.get('endDate');

    const where: any = {};
    if (memberId) where.memberId = memberId;
    if (status) where.status = status;
    if (startDate || endDate) {
      where.scheduledAt = {};
      if (startDate) where.scheduledAt.gte = new Date(startDate);
      if (endDate) where.scheduledAt.lte = new Date(endDate);
    }

    const sessions = await prisma.session.findMany({
      where,
      include: {
        member: {
          select: { id: true, name: true }
        },
        user: {
          select: { id: true, name: true }
        }
      },
      orderBy: { scheduledAt: 'desc' }
    });

    return json(sessions);
  } catch (e: any) {
    console.error('Get sessions error:', e);
    throw error(e.status || 500, e.message || '获取课时记录失败');
  }
};

export const POST: RequestHandler = async ({ request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    if (!user) {
      throw error(401, '未授权');
    }

    const body = await request.json();
    const { memberId, trainerName, sessionType, notes, scheduledAt, status } = body;

    if (!memberId || !trainerName) {
      throw error(400, '会员ID和教练姓名为必填项');
    }

    const session = await prisma.session.create({
      data: {
        memberId,
        userId: user.id,
        trainerName,
        sessionType: sessionType || null,
        notes: notes || null,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : new Date(),
        status: status || 'SCHEDULED'
      }
    });

    return json(session);
  } catch (e: any) {
    console.error('Create session error:', e);
    throw error(e.status || 500, e.message || '创建课时记录失败');
  }
};
