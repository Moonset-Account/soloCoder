import { json, type RequestHandler } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const { id } = params;
    
    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, role: true } },
        inspections: { orderBy: { createdAt: 'asc' } },
        valuations: {
          include: {
            createdBy: { select: { id: true, name: true, role: true } },
            factors: { orderBy: { id: 'asc' } }
          },
          orderBy: { createdAt: 'desc' }
        },
        negotiations: {
          include: {
            createdBy: { select: { id: true, name: true, role: true } }
          },
          orderBy: { roundNumber: 'asc' }
        },
        repairs: {
          include: {
            createdBy: { select: { id: true, name: true, role: true } },
            items: { orderBy: { createdAt: 'asc' } }
          },
          orderBy: { createdAt: 'desc' }
        },
        expenses: { orderBy: { createdAt: 'desc' } }
      }
    });

    if (!vehicle) {
      return json({ success: false, error: '车辆不存在' }, { status: 404 });
    }

    return json({ success: true, data: vehicle });
  } catch (error) {
    console.error('Get vehicle error:', error);
    return json({ success: false, error: '获取车辆详情失败' }, { status: 500 });
  }
};

export const PATCH: RequestHandler = async ({ params, request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const { id } = params;
    const body = await request.json();

    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) {
      return json({ success: false, error: '车辆不存在' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    const allowedFields = [
      'plateNumber', 'vin', 'brand', 'model', 'year', 'mileage',
      'color', 'fuelType', 'transmission', 'bodyType', 'firstRegisterDate',
      'status', 'isAbnormal', 'abnormalReason', 'purchasePrice',
      'estimatedPrice', 'finalPrice'
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (field === 'firstRegisterDate') {
          updateData[field] = body[field] ? new Date(body[field]) : null;
        } else {
          updateData[field] = body[field];
        }
      }
    }

    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: updateData
    });

    await prisma.auditLog.create({
      data: {
        vehicleId: vehicle.id,
        userId: locals.user.id,
        action: 'UPDATE',
        entityType: 'Vehicle',
        entityId: vehicle.id,
        description: `更新车辆信息：${vehicle.brand} ${vehicle.model}`,
        oldValue: JSON.stringify(existing),
        newValue: JSON.stringify(vehicle)
      }
    });

    return json({ success: true, data: vehicle });
  } catch (error) {
    console.error('Update vehicle error:', error);
    return json({ success: false, error: '更新车辆失败' }, { status: 500 });
  }
};
