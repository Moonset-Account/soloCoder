import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: { buildingId: string } }
) {
  try {
    const { buildingId } = params;
    const locations = await prisma.location.findMany({
      where: { buildingId },
      orderBy: { floor: 'asc' },
    });
    return NextResponse.json(locations);
  } catch (error) {
    console.error('Error fetching locations:', error);
    return NextResponse.json(
      { error: '获取位置列表失败' },
      { status: 500 }
    );
  }
}
