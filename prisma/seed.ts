import { PrismaClient, UserRole, BatchStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.alert.deleteMany();
  await prisma.stockLog.deleteMany();
  await prisma.replacement.deleteMany();
  await prisma.batch.deleteMany();
  await prisma.reagent.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      name: '系统管理员',
      email: 'admin@lab.com',
      role: UserRole.ADMIN,
      password: 'admin123'
    }
  });

  const warehouse = await prisma.user.create({
    data: {
      name: '仓储管理员',
      email: 'warehouse@lab.com',
      role: UserRole.WAREHOUSE,
      password: 'warehouse123'
    }
  });

  const executor = await prisma.user.create({
    data: {
      name: '执行人员',
      email: 'executor@lab.com',
      role: UserRole.EXECUTOR,
      password: 'executor123'
    }
  });

  const reagentsData = [
    { name: '生理盐水', category: '溶液', unit: '瓶', minThreshold: 20, maxThreshold: 100, unitPrice: 15.5, supplier: '国药集团' },
    { name: '无水乙醇', category: '试剂', unit: '瓶', minThreshold: 15, maxThreshold: 80, unitPrice: 25.0, supplier: '阿拉丁' },
    { name: '琼脂糖', category: '凝胶', unit: 'g', minThreshold: 50, maxThreshold: 500, unitPrice: 0.5, supplier: 'Thermo' },
    { name: 'Taq酶', category: '酶制剂', unit: 'U', minThreshold: 1000, maxThreshold: 10000, unitPrice: 0.02, supplier: 'NEB' },
    { name: 'PCR引物', category: '引物', unit: '条', minThreshold: 5, maxThreshold: 50, unitPrice: 50.0, supplier: '擎科生物' },
    { name: '离心管', category: '耗材', unit: '盒', minThreshold: 10, maxThreshold: 100, unitPrice: 35.0, supplier: 'Axygen' },
    { name: '移液器枪头', category: '耗材', unit: '盒', minThreshold: 20, maxThreshold: 200, unitPrice: 18.0, supplier: 'Eppendorf' },
    { name: '染色液', category: '染色剂', unit: 'mL', minThreshold: 100, maxThreshold: 1000, unitPrice: 0.8, supplier: 'Bio-Rad' }
  ];

  const reagents = await Promise.all(
    reagentsData.map(r => prisma.reagent.create({ data: r }))
  );

  const now = new Date();
  const futureDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);

  const batchesData = [
    { reagentIndex: 0, batchNumber: 'B2024001', quantity: 85, status: BatchStatus.AVAILABLE, expiryDate: futureDate, location: 'A-1-01' },
    { reagentIndex: 0, batchNumber: 'B2024002', quantity: 5, status: BatchStatus.LOW_STOCK, expiryDate: futureDate, location: 'A-1-02' },
    { reagentIndex: 1, batchNumber: 'E2024050', quantity: 2, status: BatchStatus.EXPIRED, expiryDate: pastDate, location: 'A-2-01' },
    { reagentIndex: 2, batchNumber: 'A2024010', quantity: 450, status: BatchStatus.AVAILABLE, expiryDate: futureDate, location: 'B-1-01' },
    { reagentIndex: 3, batchNumber: 'T2024003', quantity: 8500, status: BatchStatus.AVAILABLE, expiryDate: futureDate, location: 'C-1-01' },
    { reagentIndex: 4, batchNumber: 'P2024007', quantity: 3, status: BatchStatus.LOW_STOCK, expiryDate: futureDate, location: 'C-2-01' },
    { reagentIndex: 5, batchNumber: 'C2024015', quantity: 45, status: BatchStatus.AVAILABLE, expiryDate: futureDate, location: 'D-1-01' },
    { reagentIndex: 6, batchNumber: 'T2024020', quantity: 180, status: BatchStatus.AVAILABLE, expiryDate: futureDate, location: 'D-1-02' },
    { reagentIndex: 6, batchNumber: 'T2024021', quantity: 5, status: BatchStatus.DEPLETED, expiryDate: pastDate, location: 'D-1-03' },
    { reagentIndex: 7, batchNumber: 'S2024008', quantity: 0, status: BatchStatus.DEPLETED, expiryDate: futureDate, location: 'E-1-01' }
  ];

  await Promise.all(
    batchesData.map(b => prisma.batch.create({
      data: {
        reagentId: reagents[b.reagentIndex].id,
        batchNumber: b.batchNumber,
        quantity: b.quantity,
        status: b.status,
        expiryDate: b.expiryDate,
        location: b.location,
        createdBy: warehouse.id
      }
    }))
  );

  const alertsData = [
    { type: 'LOW_STOCK', message: '生理盐水库存不足，请及时补货', level: 'WARNING' },
    { type: 'EXPIRED', message: '无水乙醇批次已过期，请处理', level: 'CRITICAL' },
    { type: 'LOW_STOCK', message: 'PCR引物库存低于阈值', level: 'WARNING' },
    { type: 'DEPLETED', message: '移液器枪头批次已耗尽', level: 'INFO' },
    { type: 'DEPLETED', message: '染色液已完全消耗', level: 'INFO' }
  ];

  await Promise.all(
    alertsData.map(a => prisma.alert.create({ data: a }))
  );

  console.log('Seed completed!');
  console.log('Users created:');
  console.log('  Admin: admin@lab.com / admin123');
  console.log('  Warehouse: warehouse@lab.com / warehouse123');
  console.log('  Executor: executor@lab.com / executor123');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
