import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  console.log('开始播种数据...');

  await prisma.user.deleteMany();
  await prisma.wastageLog.deleteMany();
  await prisma.stockChangeLog.deleteMany();
  await prisma.materialBatch.deleteMany();
  await prisma.material.deleteMany();

  const admin = await prisma.user.create({
    data: {
      name: '系统管理员',
      email: 'admin@cafe.com',
      role: 'ADMIN',
      password: hashPassword('admin123')
    }
  });

  const warehouse = await prisma.user.create({
    data: {
      name: '仓储管理员',
      email: 'warehouse@cafe.com',
      role: 'WAREHOUSE',
      password: hashPassword('warehouse123')
    }
  });

  const staff = await prisma.user.create({
    data: {
      name: '普通员工',
      email: 'staff@cafe.com',
      role: 'STAFF',
      password: hashPassword('staff123')
    }
  });

  const materials = [
    { name: '埃塞俄比亚耶加雪菲咖啡豆', sku: 'CF-001', category: 'COFFEE_BEAN', unit: 'kg', minStock: 5, warningDays: 7, costPrice: 120 },
    { name: '巴西桑托斯咖啡豆', sku: 'CF-002', category: 'COFFEE_BEAN', unit: 'kg', minStock: 5, warningDays: 7, costPrice: 95 },
    { name: '全脂牛奶', sku: 'DA-001', category: 'DAIRY', unit: 'L', minStock: 20, warningDays: 2, costPrice: 8.5 },
    { name: '淡奶油', sku: 'DA-002', category: 'DAIRY', unit: 'L', minStock: 5, warningDays: 3, costPrice: 35 },
    { name: '香草糖浆', sku: 'SY-001', category: 'SYRUP', unit: 'L', minStock: 3, warningDays: 30, costPrice: 45 },
    { name: '焦糖糖浆', sku: 'SY-002', category: 'SYRUP', unit: 'L', minStock: 3, warningDays: 30, costPrice: 42 },
    { name: '茉莉绿茶', sku: 'TE-001', category: 'TEA', unit: 'g', minStock: 500, warningDays: 60, costPrice: 0.15 },
    { name: '锡兰红茶', sku: 'TE-002', category: 'TEA', unit: 'g', minStock: 500, warningDays: 60, costPrice: 0.12 },
    { name: '低筋面粉', sku: 'BA-001', category: 'BAKING', unit: 'kg', minStock: 10, warningDays: 45, costPrice: 6.5 },
    { name: '一次性咖啡杯', sku: 'PA-001', category: 'PACKAGING', unit: '个', minStock: 500, warningDays: 180, costPrice: 0.8 }
  ];

  const createdMaterials: { id: string; name: string; sku: string; category: string; unit: string; minStock: number; warningDays: number; costPrice: number }[] = [];
  for (const m of materials) {
    const material = await prisma.material.create({ data: m });
    createdMaterials.push(material);
  }

  const today = new Date();
  const batches = [
    { materialIndex: 0, batchNumber: 'BATCH-CF-202401001', quantity: 20, unitCost: 120, productionDays: -10, expiryDays: 80, supplier: '咖啡供应商A' },
    { materialIndex: 0, batchNumber: 'BATCH-CF-202401002', quantity: 15, unitCost: 122, productionDays: -3, expiryDays: 87, supplier: '咖啡供应商A' },
    { materialIndex: 1, batchNumber: 'BATCH-CF-202401003', quantity: 25, unitCost: 95, productionDays: -15, expiryDays: 75, supplier: '咖啡供应商B' },
    { materialIndex: 2, batchNumber: 'BATCH-DA-202401001', quantity: 50, unitCost: 8.5, productionDays: -2, expiryDays: 5, supplier: '乳业公司' },
    { materialIndex: 2, batchNumber: 'BATCH-DA-202401002', quantity: 40, unitCost: 8.5, productionDays: 0, expiryDays: 7, supplier: '乳业公司' },
    { materialIndex: 3, batchNumber: 'BATCH-DA-202401003', quantity: 10, unitCost: 35, productionDays: -1, expiryDays: 6, supplier: '乳业公司' },
    { materialIndex: 4, batchNumber: 'BATCH-SY-202401001', quantity: 12, unitCost: 45, productionDays: -20, expiryDays: 160, supplier: '糖浆供应商' },
    { materialIndex: 5, batchNumber: 'BATCH-SY-202401002', quantity: 10, unitCost: 42, productionDays: -25, expiryDays: 155, supplier: '糖浆供应商' },
    { materialIndex: 6, batchNumber: 'BATCH-TE-202401001', quantity: 2000, unitCost: 0.15, productionDays: -30, expiryDays: 330, supplier: '茶叶供应商' },
    { materialIndex: 7, batchNumber: 'BATCH-TE-202401002', quantity: 2500, unitCost: 0.12, productionDays: -35, expiryDays: 325, supplier: '茶叶供应商' },
    { materialIndex: 8, batchNumber: 'BATCH-BA-202401001', quantity: 30, unitCost: 6.5, productionDays: -40, expiryDays: 140, supplier: '烘焙原料商' },
    { materialIndex: 9, batchNumber: 'BATCH-PA-202401001', quantity: 2000, unitCost: 0.8, productionDays: -50, expiryDays: 310, supplier: '包装供应商' }
  ];

  for (const b of batches) {
    const material = createdMaterials[b.materialIndex];
    const productionDate = new Date(today);
    productionDate.setDate(today.getDate() + b.productionDays);
    const expiryDate = new Date(today);
    expiryDate.setDate(today.getDate() + b.expiryDays);

    const daysToExpiry = b.expiryDays;
    let status = 'NORMAL';
    if (daysToExpiry <= 0) status = 'EXPIRED';
    else if (daysToExpiry <= material.warningDays) status = 'WARNING';

    await prisma.materialBatch.create({
      data: {
        batchNumber: b.batchNumber,
        materialId: material.id,
        quantity: b.quantity,
        currentQuantity: b.quantity * 0.7,
        unitCost: b.unitCost,
        totalCost: b.quantity * b.unitCost,
        productionDate,
        expiryDate,
        supplier: b.supplier,
        status,
        remarks: '初始入库批次'
      }
    });
  }

  const allBatches = await prisma.materialBatch.findMany();
  
  for (let i = 0; i < 30; i++) {
    const batch = allBatches[i % allBatches.length];
    const changeTypes = ['OUTBOUND', 'OUTBOUND', 'ADJUSTMENT'];
    const changeType = changeTypes[i % changeTypes.length];
    
    const logDate = new Date(today);
    logDate.setDate(today.getDate() - (i % 15));

    if (i % 4 === 0) {
      const reasons = ['EXPIRED', 'DAMAGED', 'QUALITY_ISSUE', 'OVER_PRODUCTION'];
      await prisma.wastageLog.create({
        data: {
          materialId: batch.materialId,
          batchId: batch.id,
          quantity: Math.random() * 2 + 0.5,
          unitCost: batch.unitCost,
          totalCost: (Math.random() * 2 + 0.5) * batch.unitCost,
          reason: reasons[i % reasons.length],
          operatorId: i % 2 === 0 ? warehouse.id : staff.id,
          remarks: '日常损耗记录',
          createdAt: logDate
        }
      });
    } else {
      await prisma.stockChangeLog.create({
        data: {
          materialId: batch.materialId,
          batchId: batch.id,
          changeType,
          quantity: changeType === 'OUTBOUND' ? -(Math.random() * 3 + 1) : Math.random() * 2 - 1,
          unitCost: batch.unitCost,
          totalCost: Math.abs(Math.random() * 3 + 1) * batch.unitCost,
          operatorId: i % 2 === 0 ? warehouse.id : staff.id,
          remarks: changeType === 'OUTBOUND' ? '日常领用' : '库存调整',
          referenceNo: `REF-${String(i).padStart(4, '0')}`,
          createdAt: logDate
        }
      });
    }
  }

  console.log('数据播种完成！');
  console.log('管理员账号: admin@cafe.com / admin123');
  console.log('仓储账号: warehouse@cafe.com / warehouse123');
  console.log('员工账号: staff@cafe.com / staff123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
