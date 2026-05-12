import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  await prisma.$transaction([
    prisma.account.deleteMany(),
    prisma.expense.deleteMany(),
    prisma.production.deleteMany(),
    prisma.imposition.deleteMany(),
    prisma.order.deleteMany(),
    prisma.reconciliation.deleteMany(),
    prisma.customer.deleteMany(),
  ])

  const customer1 = await prisma.customer.create({
    data: {
      name: '星辰印刷厂',
      contact: '张经理',
      phone: '13800138001',
      email: 'zhang@xingchen.com',
      address: '北京市朝阳区印刷路88号'
    }
  })

  const customer2 = await prisma.customer.create({
    data: {
      name: '东方包装有限公司',
      contact: '李总监',
      phone: '13800138002',
      email: 'li@dongfang.com',
      address: '上海市浦东新区包装街66号'
    }
  })

  const customer3 = await prisma.customer.create({
    data: {
      name: '南方传媒集团',
      contact: '王总',
      phone: '13800138003',
      email: 'wang@nanfang.com',
      address: '广州市天河区传媒大道99号'
    }
  })

  const order1 = await prisma.order.create({
    data: {
      orderNo: 'ORD202605001',
      customerId: customer1.id,
      productName: '企业宣传册',
      specification: 'A4 双面彩印 200g铜版纸',
      quantity: 5000,
      paperType: '铜版纸',
      paperSize: 'A4',
      colorMode: '彩色',
      status: 'completed',
      orderDate: new Date('2026-05-01')
    }
  })

  const order2 = await prisma.order.create({
    data: {
      orderNo: 'ORD202605002',
      customerId: customer2.id,
      productName: '产品包装盒',
      specification: '250x150x80mm 300g白卡',
      quantity: 10000,
      paperType: '白卡纸',
      paperSize: '定制',
      colorMode: '彩色',
      status: 'in_progress',
      orderDate: new Date('2026-05-03')
    }
  })

  const order3 = await prisma.order.create({
    data: {
      orderNo: 'ORD202605003',
      customerId: customer3.id,
      productName: '杂志内页',
      specification: 'A4 80g双胶纸 黑白',
      quantity: 20000,
      paperType: '双胶纸',
      paperSize: 'A4',
      colorMode: '黑白',
      status: 'pending',
      orderDate: new Date('2026-05-05')
    }
  })

  const imp1 = await prisma.imposition.create({
    data: {
      orderId: order1.id,
      impositionNo: 'IMP202605001',
      sheetSize: '对开',
      sheetCount: 250,
      layoutCount: 16,
      materialCost: 1250.00,
      laborCost: 800.00,
      otherCost: 150.00,
      totalCost: 2200.00,
      status: 'completed',
      operator: '陈师傅'
    }
  })

  const imp2 = await prisma.imposition.create({
    data: {
      orderId: order2.id,
      impositionNo: 'IMP202605002',
      sheetSize: '四开',
      sheetCount: 500,
      layoutCount: 8,
      materialCost: 2500.00,
      laborCost: 1200.00,
      otherCost: 300.00,
      totalCost: 4000.00,
      status: 'in_progress',
      operator: '刘师傅'
    }
  })

  await prisma.production.create({
    data: {
      orderId: order1.id,
      impositionId: imp1.id,
      productionNo: 'PROD202605001',
      inputQuantity: 5200,
      outputQuantity: 5050,
      wasteQuantity: 150,
      yieldRate: 0.971,
      status: 'completed',
      operator: '陈师傅'
    }
  })

  await prisma.production.create({
    data: {
      orderId: order2.id,
      impositionId: imp2.id,
      productionNo: 'PROD202605002',
      inputQuantity: 10500,
      outputQuantity: 9800,
      wasteQuantity: 700,
      yieldRate: 0.933,
      status: 'in_progress',
      operator: '刘师傅'
    }
  })

  const expense1 = await prisma.expense.create({
    data: {
      expenseNo: 'EXP202605001',
      orderId: order1.id,
      customerId: customer1.id,
      type: 'income',
      category: '印刷费',
      amount: 8500.00,
      description: '企业宣传册印刷费用',
      status: 'confirmed',
      isVerified: true,
      verifiedBy: '财务-张姐',
      verifiedAt: new Date('2026-05-08')
    }
  })

  const expense2 = await prisma.expense.create({
    data: {
      expenseNo: 'EXP202605002',
      orderId: order2.id,
      customerId: customer2.id,
      type: 'income',
      category: '印刷费',
      amount: 15000.00,
      description: '产品包装盒印刷费用',
      status: 'confirmed',
      isVerified: true,
      verifiedBy: '财务-张姐',
      verifiedAt: new Date('2026-05-09')
    }
  })

  const expense3 = await prisma.expense.create({
    data: {
      expenseNo: 'EXP202605003',
      type: 'expense',
      category: '材料费',
      amount: 3750.00,
      description: '5月纸张采购费用',
      status: 'unconfirmed',
      isVerified: false
    }
  })

  const expense4 = await prisma.expense.create({
    data: {
      expenseNo: 'EXP202605004',
      type: 'expense',
      category: '人工费',
      amount: 2000.00,
      description: '5月生产工人工资',
      status: 'confirmed',
      isVerified: true,
      verifiedBy: '财务-张姐',
      verifiedAt: new Date('2026-05-10')
    }
  })

  await prisma.account.create({
    data: {
      accountNo: 'ACC202605001',
      expenseId: expense1.id,
      customerId: customer1.id,
      type: 'income',
      amount: 8500.00,
      paymentMethod: '银行转账',
      transactionNo: 'BANK20260508001',
      accountDate: new Date('2026-05-08'),
      status: 'completed',
      isReconciled: true,
      reconciledAt: new Date('2026-05-08'),
      operator: '财务-张姐'
    }
  })

  await prisma.account.create({
    data: {
      accountNo: 'ACC202605002',
      expenseId: expense2.id,
      customerId: customer2.id,
      type: 'income',
      amount: 7500.00,
      paymentMethod: '银行转账',
      transactionNo: 'BANK20260509001',
      accountDate: new Date('2026-05-09'),
      status: 'completed',
      isReconciled: true,
      reconciledAt: new Date('2026-05-09'),
      operator: '财务-张姐'
    }
  })

  await prisma.account.create({
    data: {
      accountNo: 'ACC202605003',
      expenseId: expense2.id,
      customerId: customer2.id,
      type: 'income',
      amount: 7500.00,
      status: 'pending',
      isReconciled: false,
      operator: '财务-张姐'
    }
  })

  await prisma.account.create({
    data: {
      accountNo: 'ACC202605004',
      expenseId: expense4.id,
      type: 'expense',
      amount: 2000.00,
      paymentMethod: '银行转账',
      transactionNo: 'PAY20260510001',
      accountDate: new Date('2026-05-10'),
      status: 'completed',
      isReconciled: true,
      reconciledAt: new Date('2026-05-10'),
      operator: '财务-张姐'
    }
  })

  await prisma.reconciliation.create({
    data: {
      reconciliationNo: 'REC202605001',
      startDate: new Date('2026-05-01'),
      endDate: new Date('2026-05-10'),
      totalIncome: 16000.00,
      totalExpense: 5750.00,
      profit: 10250.00,
      status: 'completed',
      operator: '财务-张姐'
    }
  })

  console.log('Seed data created successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
