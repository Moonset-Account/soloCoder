import { json, error } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { hasPermission, getUserFromCookie } from '$lib/auth';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    const members = await prisma.member.findMany({
      include: {
        _count: {
          select: { measurements: true, sessions: true, alerts: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return json(members);
  } catch (e) {
    console.error('Get members error:', e);
    throw error(500, '获取会员列表失败');
  }
};

export const POST: RequestHandler = async ({ request }) => {
  try {
    const cookie = request.headers.get('cookie');
    const user = await getUserFromCookie(cookie);

    if (!hasPermission(user, 'STAFF')) {
      throw error(401, '未授权');
    }

    const body = await request.json();
    const { name, gender, birthDate, phone, email, notes, totalSessions } = body;

    if (!name) {
      throw error(400, '会员姓名不能为空');
    }

    const member = await prisma.member.create({
      data: {
        name,
        gender: gender || null,
        birthDate: birthDate ? new Date(birthDate) : null,
        phone: phone || null,
        email: email || null,
        notes: notes || null,
        totalSessions: totalSessions || 0
      }
    });

    return json(member);
  } catch (e: any) {
    console.error('Create member error:', e);
    throw error(e.status || 500, e.message || '创建会员失败');
  }
};
