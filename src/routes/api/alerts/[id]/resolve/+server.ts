import type { RequestHandler } from './$types';
import prisma from '$lib/prisma';
import { json } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ params, request, locals }) => {
  try {
    const { id } = params;
    const body = await request.json();

    const alert = await prisma.alert.update({
      where: { id },
      data: {
        status: 'RESOLVED',
        resolvedAt: new Date(),
        resolvedBy: locals.user?.name || '未知',
        resolutionNotes: body.notes || null
      },
      include: { rabbit: true }
    });

    return json({ success: true, data: alert });
  } catch (error) {
    return json({ success: false, error: '解决告警失败' }, { status: 500 });
  }
};
