import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/auth';
import { uploadFile } from '@/lib/minio';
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

    const { rating, comment, signature } = await request.json();

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: '无效的评分' }, { status: 400 });
    }

    let signatureUrl = null;
    if (signature) {
      const base64Data = signature.replace(/^data:image\/png;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');
      const fileName = `signatures/${params.id}/${Date.now()}.png`;
      signatureUrl = await uploadFile(fileName, buffer, 'image/png');
    }

    const evaluation = await prisma.evaluation.create({
      data: {
        workOrderId: params.id,
        userId: payload.userId,
        rating,
        comment,
      },
    });

    await prisma.workOrder.update({
      where: { id: params.id },
      data: { status: WorkOrderStatus.VERIFIED },
    });

    await prisma.workOrderTimeline.create({
      data: {
        workOrderId: params.id,
        status: WorkOrderStatus.VERIFIED,
        userId: payload.userId,
        description: '已验收完成',
        signatureUrl,
      },
    });

    await createAuditLog({
      userId: payload.userId,
      action: AuditActions.EVALUATION_SUBMITTED,
      entityType: 'WorkOrder',
      entityId: params.id,
    });

    return NextResponse.json(evaluation);
  } catch (error) {
    console.error('Error submitting evaluation:', error);
    return NextResponse.json(
      { error: '提交评价失败' },
      { status: 500 }
    );
  }
}
