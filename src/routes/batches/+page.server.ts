import prisma from '$lib/prisma';

export async function load() {
  const batches = await prisma.materialBatch.findMany({
    include: {
      material: true
    },
    orderBy: {
      expiryDate: 'asc'
    }
  });

  return { batches };
}
