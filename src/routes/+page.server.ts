import prisma from '$lib/prisma';

export async function load() {
  const materials = await prisma.material.findMany({
    include: {
      batches: true
    }
  });

  const batches = await prisma.materialBatch.findMany();
  const warningBatches = batches.filter(b => b.status === 'WARNING').length;
  const expiredBatches = batches.filter(b => b.status === 'EXPIRED').length;
  
  const totalStockValue = batches.reduce((sum, b) => sum + (b.currentQuantity * b.unitCost), 0);
  
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentWastage = await prisma.wastageLog.findMany({
    where: { createdAt: { gte: thirtyDaysAgo } }
  });
  const monthlyWastage = recentWastage.reduce((sum, w) => sum + w.totalCost, 0);

  const lowStockMaterials = materials.filter(m => {
    const totalStock = m.batches.reduce((sum, b) => sum + b.currentQuantity, 0);
    return totalStock < m.minStock;
  }).length;

  return {
    stats: {
      totalMaterials: materials.length,
      warningBatches,
      expiredBatches,
      totalStockValue,
      monthlyWastage,
      lowStockMaterials
    },
    materials: materials.slice(0, 5),
    recentBatches: batches.slice(0, 5)
  };
}
