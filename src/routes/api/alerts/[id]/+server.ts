import { json, error } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { hasPermission, getUserFromCookie } from '$lib/auth';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ params, request }) => {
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
    const { action } = body;

    let updateData: any = {};

    if (action === 'acknowledge') {
      updateData = {
        status: 'ACKNOWLEDGED',
        acknowledgedAt: new Date()
      };
    } else if (action === 'resolve') {
      updateData = {
        status: 'RESOLVED',
        resolvedAt: new Date()
      };
    }

    const alert = await prisma.alert.update({
      where: { id: params.id },
      data: updateData
    });

    return json(alert);
  } catch (e: any) {
    console.error('Update alert error:', e);
    throw error(e.status || 500, e.message || '更新告警失败');
  }
};
