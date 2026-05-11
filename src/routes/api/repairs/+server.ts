import { json, type RequestHandler } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { generateOrderNumber } from '$lib/utils';

export const GET: RequestHandler = async ({ url, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const status = url.searchParams.get('status');
    const vehicleId = url.searchParams.get('vehicleId');

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (vehicleId) where.vehicleId = vehicleId;

    const repairs = await prisma.repairOrder.findMany({
      where,
      include: {
        vehicle: { select: { id: true, plateNumber: true, brand: true, model: true } },
        createdBy: { select: { id: true, name: true } },
        items: { orderBy: { createdAt: 'asc' } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return json({ success: true, data: repairs });
  } catch (error) {
    console.error('Get repairs error:', error);
    return json({ success: false, error: '获取维修订单失败' }, { status: 500 });
  }
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { vehicleId, description, category, estimatedCost, items, assignedTo } = body;

    if (!vehicleId || !description || estimatedCost === undefined) {
      return json({ success: false, error: '请填写必填字段' }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) {
      return json({ success: false, error: '车辆不存在' }, { status: 404 });
    }

    const orderNumber = generateOrderNumber('RO');

    const repair = await prisma.repairOrder.create({
      data: {
        orderNumber,
        vehicleId,
        createdById: locals.user.id,
        description,
        category: category || 'OTHER',
        estimatedCost,
        assignedTo: assignedTo || null,
        items: items && items.length > 0 ? {
          create: items.map((item: { name: string; description?: string; quantity?: number; unitPrice: number; totalPrice?: number }) => ({
            name: item.name,
            description: item.description || null,
            quantity: item.quantity || 1,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice || (item.unitPrice * (item.quantity || 1))
          }))
        } : undefined
      },
      include: { items: true }
    });

    if (vehicle.status === 'NEGOTIATION_COMPLETED' || vehicle.status === 'PURCHASED') {
      await prisma.vehicle.update({
        where: { id: vehicleId },
        data: { status: 'PREPARATION_IN_PROGRESS' }
      });
    }

    await prisma.auditLog.create({
      data: {
        vehicleId,
        userId: locals.user.id,
        action: 'CREATE',
        entityType: 'RepairOrder',
        entityId: repair.id,
        description: `创建维修订单：${orderNumber}，预计费用¥${estimatedCost.toLocaleString()}`
      }
    });

    return json({ success: true, data: repair });
  } catch (error) {
    console.error('Create repair error:', error);
    return json({ success: false, error: '创建维修订单失败' }, { status: 500 });
  }
};
