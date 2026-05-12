import prisma from '$lib/prisma';

export async function load() {
  const wastageLogs = await prisma.wastageLog.findMany({
    include: {
      material: true,
      batch: true,
      operator: {
        select: {
          name: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    },
    take: 50
  });

  const summary = await prisma.wastageLog.groupBy({
    by: ['reason'],
    _sum: {
      totalCost: true,
      quantity: true
    }
  });

  return { wastageLogs, summary };
}
