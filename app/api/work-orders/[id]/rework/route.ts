import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { createAuditLog, AuditActions } from '@/lib/audit';
import { WorkOrderStatus } from '@prisma/client';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Token无效' }, { status: 401 });
    }

    const { reason } = await request.json();

    if (!reason?.trim()) {
      return NextResponse.json({ error: '返修原因不能为空' }, { status: 400 });
    }

    const workOrder = await prisma.workOrder.findUnique({
      where: { id: params.id },
    });

    if (!workOrder) {
      return NextResponse.json({ error: '工单不存在' }, { status: 404 });
    }

    const reworkOrder = await prisma.workOrder.create({
      data: {
        title: `返修: ${workOrder.title}`,
        description: `返修原因: ${reason}\n\n原工单描述: ${workOrder.description}`,
        category: workOrder.category,
        priority: workOrder.priority,
        status: WorkOrderStatus.PENDING,
        creatorId: payload.userId,
        buildingId: workOrder.buildingId,
        locationId: workOrder.locationId,
        locationNote: workOrder.locationNote,
        contactPhone: workOrder.contactPhone,
        reworkId: params.id,
        isRework: true,
        reworkReason: reason,
      },
    });

    await prisma.workOrder.update({
      where: { id: params.id },
      data: { status: WorkOrderStatus.IN_PROGRESS },
    });

    await prisma.workOrderTimeline.create({
      data: {
        workOrderId: reworkOrder.id,
        status: WorkOrderStatus.PENDING,
        userId: payload.userId,
        description: `返修工单已创建，原因: ${reason}`,
      },
    });

    await prisma.workOrderTimeline.create({
      data: {
        workOrderId: params.id,
        status: WorkOrderStatus.IN_PROGRESS,
        userId: payload.userId,
        description: `申请返修，原因: ${reason}`,
      },
    });

    await createAuditLog({
      userId: payload.userId,
      action: AuditActions.WORK_ORDER_REWORKED,
      entityType: 'WorkOrder',
      entityId: params.id,
    });

    return NextResponse.json(reworkOrder);
  } catch (error) {
    console.error('Error creating rework order:', error);
    return NextResponse.json(
      { error: '申请返修失败' },
      { status: 500 }
    );
  }
}
