import { json, type RequestHandler } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export const GET: RequestHandler = async ({ url, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const vehicleId = url.searchParams.get('vehicleId');
    const isReimbursed = url.searchParams.get('isReimbursed');

    const where: Record<string, unknown> = {};
    if (vehicleId) where.vehicleId = vehicleId;
    if (isReimbursed !== null) where.isReimbursed = isReimbursed === 'true';

    const expenses = await prisma.expense.findMany({
      where,
      include: {
        vehicle: { select: { id: true, plateNumber: true, brand: true, model: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return json({ success: true, data: expenses });
  } catch (error) {
    console.error('Get expenses error:', error);
    return json({ success: false, error: '获取费用记录失败' }, { status: 500 });
  }
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { vehicleId, expenseType, description, amount } = body;

    if (!vehicleId || !expenseType || !description || amount === undefined) {
      return json({ success: false, error: '请填写必填字段' }, { status: 400 });
    }

    const expense = await prisma.expense.create({
      data: {
        vehicleId,
        expenseType,
        description,
        amount,
        createdBy: locals.user.id
      }
    });

    await prisma.auditLog.create({
      data: {
        vehicleId,
        userId: locals.user.id,
        action: 'CREATE',
        entityType: 'Expense',
        entityId: expense.id,
        description: `添加费用记录：${description}，¥${amount.toLocaleString()}`
      }
    });

    return json({ success: true, data: expense });
  } catch (error) {
    console.error('Create expense error:', error);
    return json({ success: false, error: '创建费用记录失败' }, { status: 500 });
  }
};

export const PATCH: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: '未登录' }, { status: 401 });
  }

  if (locals.user.role !== 'ADMIN') {
    return json({ success: false, error: '无权限核销费用' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { ids, isReimbursed } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return json({ success: false, error: '请选择要操作的费用记录' }, { status: 400 });
    }

    const result = await prisma.expense.updateMany({
      where: { id: { in: ids } },
      data: {
        isReimbursed: isReimbursed === true,
        reimbursedAt: isReimbursed ? new Date() : null
      }
    });

    return json({ success: true, data: { updated: result.count } });
  } catch (error) {
    console.error('Update expenses error:', error);
    return json({ success: false, error: '核销费用失败' }, { status: 500 });
  }
};
