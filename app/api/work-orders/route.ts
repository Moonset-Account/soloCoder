import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { uploadFile } from '@/lib/minio';
import { createAuditLog, AuditActions } from '@/lib/audit';
import { WorkOrderStatus, Priority } from '@prisma/client';

export async function POST(request: Request) {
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

    const formData = await request.formData();
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const category = formData.get('category') as string;
    const priority = (formData.get('priority') as string) || 'MEDIUM';
    const buildingId = formData.get('buildingId') as string;
    const locationId = formData.get('locationId') as string;
    const locationNote = formData.get('locationNote') as string;
    const contactPhone = formData.get('contactPhone') as string;
    const pointX = formData.get('pointX') as string;
    const pointY = formData.get('pointY') as string;
    const photos = formData.getAll('photos') as File[];

    if (!title || !description || !category || !buildingId) {
      return NextResponse.json(
        { error: '请填写所有必填字段' },
        { status: 400 }
      );
    }

    const workOrder = await prisma.workOrder.create({
      data: {
        title,
        description,
        category,
        priority: priority as Priority,
        status: WorkOrderStatus.PENDING,
        creatorId: payload.userId,
        buildingId,
        locationId: locationId || null,
        locationNote: locationNote || null,
        contactPhone: contactPhone || null,
      },
    });

    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      const buffer = Buffer.from(await photo.arrayBuffer());
      const fileName = `work-order/${workOrder.id}/${Date.now()}-${photo.name}`;
      const url = await uploadFile(fileName, buffer, photo.type);

      const annotationsKey = `annotations_${i}`;
      const annotationsStr = formData.get(annotationsKey) as string;
      const annotations = annotationsStr ? JSON.parse(annotationsStr) : [];

      await prisma.workOrderPhoto.create({
        data: {
          workOrderId: workOrder.id,
          url,
          fileName: photo.name,
          fileSize: photo.size,
          annotation: annotations.length > 0 ? JSON.stringify(annotations[0]?.note) : null,
          annotationX: pointX ? parseFloat(pointX) : null,
          annotationY: pointY ? parseFloat(pointY) : null,
          uploadedById: payload.userId,
        },
      });
    }

    await prisma.workOrderTimeline.create({
      data: {
        workOrderId: workOrder.id,
        status: WorkOrderStatus.PENDING,
        userId: payload.userId,
        description: '工单已创建',
      },
    });

    await createAuditLog({
      userId: payload.userId,
      action: AuditActions.WORK_ORDER_CREATED,
      entityType: 'WorkOrder',
      entityId: workOrder.id,
    });

    return NextResponse.json(workOrder);
  } catch (error) {
    console.error('Error creating work order:', error);
    return NextResponse.json(
      { error: '创建工单失败，请稍后重试' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const assigneeId = searchParams.get('assigneeId');
    const buildingId = searchParams.get('buildingId');

    let where: any = {};

    if (payload.role === 'STUDENT') {
      where.creatorId = payload.userId;
    } else if (payload.role === 'MAINTENANCE_WORKER') {
      where.OR = [
        { assigneeId: payload.userId },
        { status: 'PENDING' },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (assigneeId) {
      where.assigneeId = assigneeId;
    }

    if (buildingId) {
      where.buildingId = buildingId;
    }

    const workOrders = await prisma.workOrder.findMany({
      where,
      include: {
        creator: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
        building: { select: { id: true, name: true } },
        photos: { take: 1 },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(workOrders);
  } catch (error) {
    console.error('Error fetching work orders:', error);
    return NextResponse.json(
      { error: '获取工单列表失败' },
      { status: 500 }
    );
  }
}
