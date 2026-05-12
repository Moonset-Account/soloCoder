import type { RequestHandler } from './$types';
import prisma from '$lib/prisma';
import { json } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ params, locals }) => {
  try {
    const { id } = params;

    const alert = await prisma.alert.update({
      where: { id },
      data: {
        status: 'ACKNOWLEDGED',
        acknowledgedAt: new Date(),
        acknowledgedBy: locals.user?.name || '未知'
      },
      include: { rabbit: true }
    });

    return json({ success: true, data: alert });
  } catch (error) {
    return json({ success: false, error: '确认告警失败' }, { status: 500 });
  }
};
