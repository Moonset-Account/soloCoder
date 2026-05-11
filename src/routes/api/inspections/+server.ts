import { json, type RequestHandler } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { vehicleId, items } = body;

    if (!vehicleId || !items || !Array.isArray(items) || items.length === 0) {
      return json({ success: false, error: '请提供检测项' }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle) {
      return json({ success: false, error: '车辆不存在' }, { status: 404 });
    }

    for (const item of items) {
      await prisma.inspectionItem.create({
        data: {
          vehicleId,
          category: item.category,
          name: item.name,
          description: item.description || null,
          condition: item.condition || 'GOOD',
          estimatedCost: item.estimatedCost || null,
          notes: item.notes || null,
          imageUrls: item.imageUrls ? JSON.stringify(item.imageUrls) : '[]'
        }
      });
    }

    const updatedVehicle = await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { status: 'INSPECTION_COMPLETED' }
    });

    await prisma.auditLog.create({
      data: {
        vehicleId,
        userId: locals.user.id,
        action: 'UPDATE',
        entityType: 'Vehicle',
        entityId: vehicleId,
        description: `完成车辆检测：${vehicle.brand} ${vehicle.model}`
      }
    });

    return json({ success: true, data: updatedVehicle });
  } catch (error) {
    console.error('Create inspection error:', error);
    return json({ success: false, error: '保存检测项失败' }, { status: 500 });
  }
};

export const PATCH: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, category, name, description, condition, estimatedCost, notes, imageUrls } = body;

    if (!id) {
      return json({ success: false, error: '请提供检测项ID' }, { status: 400 });
    }

    const existing = await prisma.inspectionItem.findUnique({ where: { id } });
    if (!existing) {
      return json({ success: false, error: '检测项不存在' }, { status: 404 });
    }

    const item = await prisma.inspectionItem.update({
      where: { id },
      data: {
        category: category || existing.category,
        name: name || existing.name,
        description: description !== undefined ? description : existing.description,
        condition: condition || existing.condition,
        estimatedCost: estimatedCost !== undefined ? estimatedCost : existing.estimatedCost,
        notes: notes !== undefined ? notes : existing.notes,
        imageUrls: imageUrls ? JSON.stringify(imageUrls) : existing.imageUrls,
        version: existing.version + 1
      }
    });

    return json({ success: true, data: item });
  } catch (error) {
    console.error('Update inspection error:', error);
    return json({ success: false, error: '更新检测项失败' }, { status: 500 });
  }
};
