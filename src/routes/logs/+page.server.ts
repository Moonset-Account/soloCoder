import prisma from '$lib/prisma';

export async function load() {
  const logs = await prisma.stockChangeLog.findMany({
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

  return { logs };
}
