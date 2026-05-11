import { json, type RequestHandler } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export const PATCH: RequestHandler = async ({ params, request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const { id } = params;
    const body = await request.json();
    const { status, actualCost, startDate, completedDate, notes } = body;

    const repair = await prisma.repairOrder.findUnique({ where: { id } });
    if (!repair) {
      return json({ success: false, error: '维修订单不存在' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (status) updateData.status = status;
    if (actualCost !== undefined) updateData.actualCost = actualCost;
    if (startDate) updateData.startDate = new Date(startDate);
    if (completedDate) updateData.completedDate = new Date(completedDate);
    if (notes !== undefined) updateData.notes = notes;

    const updated = await prisma.repairOrder.update({
      where: { id },
      data: updateData
    });

    if (status === 'COMPLETED') {
      const pendingRepairs = await prisma.repairOrder.count({
        where: {
          vehicleId: repair.vehicleId,
          status: { in: ['PENDING', 'IN_PROGRESS'] },
          NOT: { id }
        }
      });

      if (pendingRepairs === 0) {
        await prisma.vehicle.update({
          where: { id: repair.vehicleId },
          data: { status: 'PREPARATION_COMPLETED' }
        });
      }
    }

    await prisma.auditLog.create({
      data: {
        vehicleId: repair.vehicleId,
        userId: locals.user.id,
        action: 'UPDATE',
        entityType: 'RepairOrder',
        entityId: id,
        description: `更新维修订单：${repair.orderNumber}${status ? `，状态：${status}` : ''}`
      }
    });

    return json({ success: true, data: updated });
  } catch (error) {
    console.error('Update repair error:', error);
    return json({ success: false, error: '更新维修订单失败' }, { status: 500 });
  }
};
