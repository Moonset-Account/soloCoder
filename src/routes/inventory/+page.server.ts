import prisma from '$lib/prisma';

export async function load() {
  const materials = await prisma.material.findMany({
    include: {
      batches: {
        where: {
          status: {
            not: 'USED_UP'
          }
        }
      }
    }
  });

  return { materials };
}
