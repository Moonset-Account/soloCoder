import type { RequestHandler } from './$types';
import prisma from '$lib/prisma';
import { json } from '@sveltejs/kit';

export const POST: RequestHandler = async ({ params, locals }) => {
  try {
    const { id } = params;

    const record = await prisma.weightRecord.update({
      where: { id },
      data: {
        isLocked: true,
        lockedAt: new Date(),
        lockedBy: locals.user?.name || '未知'
      },
      include: { rabbit: true }
    });

    return json({ success: true, data: record });
  } catch (error) {
    return json({ success: false, error: '锁定记录失败' }, { status: 500 });
  }
};
