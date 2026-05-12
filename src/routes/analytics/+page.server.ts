import prisma from '$lib/prisma';

export async function load() {
  const batches = await prisma.materialBatch.findMany({
    include: { material: true },
    where: {
      status: { in: ['WARNING', 'EXPIRED'] }
    }
  });

  const materials = await prisma.material.findMany({
    include: { batches: true }
  });

  const lowStockMaterials = materials.filter(m => {
    const total = m.batches.reduce((sum, b) => sum + b.currentQuantity, 0);
    return total < m.minStock;
  }).map(m => ({
    ...m,
    currentStock: m.batches.reduce((sum, b) => sum + b.currentQuantity, 0)
  }));

  const last30Days = new Date();
  last30Days.setDate(last30Days.getDate() - 30);
  const usageData = await prisma.stockChangeLog.groupBy({
    by: ['materialId'],
    where: {
      changeType: 'OUTBOUND',
      createdAt: { gte: last30Days }
    },
    _sum: { quantity: true }
  });

  const replenishmentSuggestions = lowStockMaterials.map(m => {
    const usage = usageData.find(u => u.materialId === m.id);
    const dailyUsage = usage ? Math.abs(usage._sum.quantity || 0) / 30 : m.minStock / 30;
    const suggestedQty = Math.max(m.minStock * 2 - m.currentStock, dailyUsage * 14);
    return {
      material: m,
      currentStock: m.currentStock,
      minStock: m.minStock,
      dailyUsage,
      suggestedQty: Math.round(suggestedQty * 100) / 100
    };
  });

  return {
    warningBatches: batches.filter(b => b.status === 'WARNING'),
    expiredBatches: batches.filter(b => b.status === 'EXPIRED'),
    lowStockMaterials,
    replenishmentSuggestions
  };
}
