import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  console.log('开始种子数据...');

  // 创建用户
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: hashPassword('admin123'),
      name: '系统管理员',
      role: 'ADMIN'
    }
  });

  const reviewer = await prisma.user.upsert({
    where: { username: 'reviewer' },
    update: {},
    create: {
      username: 'reviewer',
      password: hashPassword('reviewer123'),
      name: '张审核',
      role: 'REVIEWER'
    }
  });

  const processor = await prisma.user.upsert({
    where: { username: 'processor' },
    update: {},
    create: {
      username: 'processor',
      password: hashPassword('processor123'),
      name: '李处理',
      role: 'PROCESSOR'
    }
  });

  console.log('用户创建完成');

  // 创建车辆 1 - 已完成整个流程的车
  const vehicle1 = await prisma.vehicle.upsert({
    where: { plateNumber: '粤A12345' },
    update: {},
    create: {
      plateNumber: '粤A12345',
      vin: 'LSVCD2A41CN234567',
      brand: '大众',
      model: '迈腾 330TSI',
      year: 2020,
      mileage: 58000,
      color: '黑色',
      fuelType: 'GASOLINE',
      transmission: 'DSG',
      bodyType: '轿车',
      firstRegisterDate: new Date('2020-06-15'),
      purchasePrice: 132000,
      estimatedPrice: 145000,
      finalPrice: 142000,
      status: 'SOLD',
      createdById: processor.id
    }
  });

  // 创建车辆 2 - 正在估价中
  const vehicle2 = await prisma.vehicle.upsert({
    where: { plateNumber: '粤B67890' },
    update: {},
    create: {
      plateNumber: '粤B67890',
      vin: 'LBVPS3105NSD12345',
      brand: '宝马',
      model: '320Li',
      year: 2021,
      mileage: 32000,
      color: '白色',
      fuelType: 'GASOLINE',
      transmission: 'AUTOMATIC',
      bodyType: '轿车',
      firstRegisterDate: new Date('2021-03-20'),
      status: 'VALUATION_PENDING_REVIEW',
      createdById: processor.id
    }
  });

  // 创建车辆 3 - 正在维修整备
  const vehicle3 = await prisma.vehicle.upsert({
    where: { plateNumber: '粤C54321' },
    update: {},
    create: {
      plateNumber: '粤C54321',
      vin: 'LGBF2AE09DY098765',
      brand: '日产',
      model: '天籁 2.0L',
      year: 2019,
      mileage: 85000,
      color: '银色',
      fuelType: 'GASOLINE',
      transmission: 'CVT',
      bodyType: '轿车',
      firstRegisterDate: new Date('2019-08-10'),
      purchasePrice: 85000,
      status: 'PREPARATION_IN_PROGRESS',
      createdById: processor.id
    }
  });

  // 创建车辆 4 - 异常单（里程疑似调表）
  const vehicle4 = await prisma.vehicle.upsert({
    where: { plateNumber: '粤D98765' },
    update: {},
    create: {
      plateNumber: '粤D98765',
      vin: 'LFMA180C6H0123456',
      brand: '丰田',
      model: '凯美瑞 2.5G',
      year: 2017,
      mileage: 25000,
      color: '黑色',
      fuelType: 'GASOLINE',
      transmission: 'AUTOMATIC',
      bodyType: '轿车',
      firstRegisterDate: new Date('2017-11-05'),
      status: 'INSPECTION_COMPLETED',
      isAbnormal: true,
      abnormalReason: '里程疑似调表，实际公里数可能超过10万公里',
      createdById: processor.id
    }
  });

  // 创建车辆 5 - 待检测
  const vehicle5 = await prisma.vehicle.upsert({
    where: { plateNumber: '粤E24680' },
    update: {},
    create: {
      plateNumber: '粤E24680',
      vin: 'LHGCR2638N8000001',
      brand: '本田',
      model: '雅阁 260TURBO',
      year: 2022,
      mileage: 15000,
      color: '蓝色',
      fuelType: 'GASOLINE',
      transmission: 'CVT',
      bodyType: '轿车',
      firstRegisterDate: new Date('2022-05-18'),
      status: 'PENDING_INSPECTION',
      createdById: processor.id
    }
  });

  // 创建车辆 6 - 议价中
  const vehicle6 = await prisma.vehicle.upsert({
    where: { plateNumber: '粤F13579' },
    update: {},
    create: {
      plateNumber: '粤F13579',
      vin: 'LNBMDBAF8HR123456',
      brand: '奔驰',
      model: 'C200L',
      year: 2018,
      mileage: 65000,
      color: '红色',
      fuelType: 'GASOLINE',
      transmission: 'AUTOMATIC',
      bodyType: '轿车',
      firstRegisterDate: new Date('2018-09-22'),
      status: 'NEGOTIATION_IN_PROGRESS',
      createdById: processor.id
    }
  });

  console.log('车辆创建完成');

  // 为车辆 1 创建检测项
  const inspectionItems1 = [
    { category: 'EXTERIOR', name: '前保险杠', condition: 'GOOD', notes: '轻微划痕，无需修复', imageUrls: '[]' },
    { category: 'EXTERIOR', name: '左前翼子板', condition: 'FAIR', estimatedCost: 1500, notes: '凹陷，需要钣金修复', imageUrls: '[]' },
    { category: 'EXTERIOR', name: '右后车门', condition: 'GOOD', notes: '状态良好', imageUrls: '[]' },
    { category: 'EXTERIOR', name: '后保险杠', condition: 'POOR', estimatedCost: 800, notes: '破裂，需要更换', imageUrls: '[]' },
    { category: 'INTERIOR', name: '座椅真皮', condition: 'GOOD', notes: '无明显磨损', imageUrls: '[]' },
    { category: 'INTERIOR', name: '仪表盘', condition: 'EXCELLENT', notes: '功能正常', imageUrls: '[]' },
    { category: 'ENGINE', name: '发动机机油', condition: 'FAIR', estimatedCost: 500, notes: '需要更换', imageUrls: '[]' },
    { category: 'ENGINE', name: '正时皮带', condition: 'GOOD', notes: '状态良好', imageUrls: '[]' },
    { category: 'CHASSIS', name: '悬挂系统', condition: 'GOOD', notes: '无异常', imageUrls: '[]' },
    { category: 'TIRES', name: '四条轮胎', condition: 'FAIR', estimatedCost: 3200, notes: '磨损严重，建议更换', imageUrls: '[]' },
    { category: 'ELECTRICAL', name: '空调系统', condition: 'GOOD', notes: '制冷效果良好', imageUrls: '[]' },
    { category: 'DOCUMENTS', name: '行驶证', condition: 'EXCELLENT', notes: '齐全有效', imageUrls: '[]' },
    { category: 'DOCUMENTS', name: '登记证书', condition: 'EXCELLENT', notes: '一手车', imageUrls: '[]' }
  ];

  for (const item of inspectionItems1) {
    await prisma.inspectionItem.upsert({
      where: { id: `inspect-${vehicle1.id}-${item.category}-${item.name}` },
      update: {},
      create: {
        id: `inspect-${vehicle1.id}-${item.category}-${item.name}`,
        vehicleId: vehicle1.id,
        ...item
      }
    });
  }

  // 为车辆 2 创建检测项
  const inspectionItems2 = [
    { category: 'EXTERIOR', name: '全车漆面', condition: 'EXCELLENT', notes: '原车漆，无事故', imageUrls: '[]' },
    { category: 'INTERIOR', name: '内饰整体', condition: 'EXCELLENT', notes: '准新车状态', imageUrls: '[]' },
    { category: 'ENGINE', name: '发动机', condition: 'EXCELLENT', notes: '运行平稳', imageUrls: '[]' },
    { category: 'TIRES', name: '轮胎', condition: 'GOOD', notes: '胎纹较深', imageUrls: '[]' },
    { category: 'DOCUMENTS', name: '手续', condition: 'EXCELLENT', notes: '齐全', imageUrls: '[]' }
  ];

  for (const item of inspectionItems2) {
    await prisma.inspectionItem.upsert({
      where: { id: `inspect-${vehicle2.id}-${item.category}-${item.name}` },
      update: {},
      create: {
        id: `inspect-${vehicle2.id}-${item.category}-${item.name}`,
        vehicleId: vehicle2.id,
        ...item
      }
    });
  }

  // 为车辆 3 创建检测项
  const inspectionItems3 = [
    { category: 'EXTERIOR', name: '前挡风玻璃', condition: 'POOR', estimatedCost: 2000, notes: '有裂纹，需更换', imageUrls: '[]' },
    { category: 'EXTERIOR', name: '左后尾灯', condition: 'FAIR', estimatedCost: 600, notes: '进水，需更换', imageUrls: '[]' },
    { category: 'ENGINE', name: '火花塞', condition: 'FAIR', estimatedCost: 800, notes: '需要更换', imageUrls: '[]' },
    { category: 'ENGINE', name: '变速箱油', condition: 'FAIR', estimatedCost: 1200, notes: '需要更换', imageUrls: '[]' },
    { category: 'INTERIOR', name: '座椅', condition: 'POOR', estimatedCost: 2500, notes: '破损，需要重新包真皮', imageUrls: '[]' },
    { category: 'DOCUMENTS', name: '保险', condition: 'FAIR', notes: '下个月到期', imageUrls: '[]' }
  ];

  for (const item of inspectionItems3) {
    await prisma.inspectionItem.upsert({
      where: { id: `inspect-${vehicle3.id}-${item.category}-${item.name}` },
      update: {},
      create: {
        id: `inspect-${vehicle3.id}-${item.category}-${item.name}`,
        vehicleId: vehicle3.id,
        ...item
      }
    });
  }

  // 为车辆 4 创建检测项（异常单）
  const inspectionItems4 = [
    { category: 'ENGINE', name: '发动机', condition: 'GOOD', notes: '运行正常', imageUrls: '[]' },
    { category: 'EXTERIOR', name: '车身外观', condition: 'FAIR', notes: '多处划痕', imageUrls: '[]' },
    { category: 'DOCUMENTS', name: '保养记录', condition: 'CRITICAL', notes: '4S店保养记录与里程不符，疑似调表车', imageUrls: '[]' }
  ];

  for (const item of inspectionItems4) {
    await prisma.inspectionItem.upsert({
      where: { id: `inspect-${vehicle4.id}-${item.category}-${item.name}` },
      update: {},
      create: {
        id: `inspect-${vehicle4.id}-${item.category}-${item.name}`,
        vehicleId: vehicle4.id,
        ...item
      }
    });
  }

  // 为车辆 6 创建检测项
  const inspectionItems6 = [
    { category: 'EXTERIOR', name: '全车', condition: 'GOOD', notes: '状态良好', imageUrls: '[]' },
    { category: 'ENGINE', name: '发动机', condition: 'GOOD', notes: '运行正常', imageUrls: '[]' },
    { category: 'INTERIOR', name: '内饰', condition: 'GOOD', notes: '正常磨损', imageUrls: '[]' }
  ];

  for (const item of inspectionItems6) {
    await prisma.inspectionItem.upsert({
      where: { id: `inspect-${vehicle6.id}-${item.category}-${item.name}` },
      update: {},
      create: {
        id: `inspect-${vehicle6.id}-${item.category}-${item.name}`,
        vehicleId: vehicle6.id,
        ...item
      }
    });
  }

  console.log('检测项创建完成');

  // 为车辆 1 创建估价（已批准）
  const valuation1 = await prisma.valuation.upsert({
    where: { id: `val-${vehicle1.id}-v1` },
    update: {},
    create: {
      id: `val-${vehicle1.id}-v1`,
      vehicleId: vehicle1.id,
      createdById: processor.id,
      basePrice: 135000,
      inspectionDeduction: 6000,
      marketAdjustment: 1000,
      proposedPrice: 130000,
      status: 'APPROVED',
      reviewedById: reviewer.id,
      reviewComment: '价格合理，同意批准',
      isLatest: true
    }
  });

  // 创建估价依据明细
  const factors1 = [
    { factorType: '车型评估', factorName: '基础指导价', description: '2020款大众迈腾 330TSI', impact: 135000, impactType: 'ADDITION' },
    { factorType: '车况调整', factorName: '左前翼子板钣金', description: '凹陷修复费用', impact: 1500, impactType: 'DEDUCTION' },
    { factorType: '车况调整', factorName: '后保险杠更换', description: '破裂需更换', impact: 800, impactType: 'DEDUCTION' },
    { factorType: '保养调整', factorName: '机油更换', description: '需做保养', impact: 500, impactType: 'DEDUCTION' },
    { factorType: '车况调整', factorName: '轮胎更换', description: '四条轮胎磨损严重', impact: 3200, impactType: 'DEDUCTION' },
    { factorType: '市场调整', factorName: '同车龄行情', description: '近期市场成交价偏高', impact: 1000, impactType: 'ADDITION' }
  ];

  for (const factor of factors1) {
    await prisma.valuationFactor.upsert({
      where: { id: `factor-${valuation1.id}-${factor.factorName}` },
      update: {},
      create: {
        id: `factor-${valuation1.id}-${factor.factorName}`,
        valuationId: valuation1.id,
        ...factor
      }
    });
  }

  // 为车辆 2 创建估价（待审核）
  const valuation2 = await prisma.valuation.upsert({
    where: { id: `val-${vehicle2.id}-v1` },
    update: {},
    create: {
      id: `val-${vehicle2.id}-v1`,
      vehicleId: vehicle2.id,
      createdById: processor.id,
      basePrice: 240000,
      inspectionDeduction: 0,
      marketAdjustment: 5000,
      proposedPrice: 245000,
      status: 'PENDING_REVIEW',
      isLatest: true,
      additionalNotes: '车况极好，准新车，建议适当提价'
    }
  });

  const factors2 = [
    { factorType: '车型评估', factorName: '基础指导价', description: '2021款宝马 320Li', impact: 240000, impactType: 'ADDITION' },
    { factorType: '车况调整', factorName: '全车原漆', description: '无事故，原车漆', impact: 3000, impactType: 'ADDITION' },
    { factorType: '车况调整', factorName: '低里程', description: '仅3.2万公里', impact: 2000, impactType: 'ADDITION' }
  ];

  for (const factor of factors2) {
    await prisma.valuationFactor.upsert({
      where: { id: `factor-${valuation2.id}-${factor.factorName}` },
      update: {},
      create: {
        id: `factor-${valuation2.id}-${factor.factorName}`,
        valuationId: valuation2.id,
        ...factor
      }
    });
  }

  // 为车辆 6 创建估价（已批准）
  const valuation6 = await prisma.valuation.upsert({
    where: { id: `val-${vehicle6.id}-v1` },
    update: {},
    create: {
      id: `val-${vehicle6.id}-v1`,
      vehicleId: vehicle6.id,
      createdById: processor.id,
      basePrice: 190000,
      inspectionDeduction: 3000,
      marketAdjustment: -2000,
      proposedPrice: 185000,
      status: 'APPROVED',
      reviewedById: reviewer.id,
      reviewComment: '价格合理',
      isLatest: true
    }
  });

  console.log('估价创建完成');

  // 为车辆 1 创建议价记录（多轮议价）
  const negotiations1 = [
    {
      roundNumber: 1,
      sellerAskingPrice: 145000,
      ourOfferPrice: 128000,
      negotiationResult: 'CONTINUING',
      notes: '第一轮报价，卖方期望较高',
      contactName: '王车主',
      contactPhone: '13800138001'
    },
    {
      roundNumber: 2,
      sellerAskingPrice: 142000,
      ourOfferPrice: 128000,
      counterPrice: 135000,
      negotiationResult: 'CONTINUING',
      notes: '卖方降到14.2万，我方坚持12.8万，对方还价13.5万'
    },
    {
      roundNumber: 3,
      sellerAskingPrice: 142000,
      ourOfferPrice: 130000,
      counterPrice: 132000,
      negotiationResult: 'AGREED',
      notes: '我方提到13万，对方13.2万成交'
    }
  ];

  for (const [index, neg] of negotiations1.entries()) {
    await prisma.negotiation.upsert({
      where: { id: `neg-${vehicle1.id}-r${index + 1}` },
      update: {},
      create: {
        id: `neg-${vehicle1.id}-r${index + 1}`,
        vehicleId: vehicle1.id,
        createdById: processor.id,
        ...neg
      }
    });
  }

  // 为车辆 6 创建议价记录（进行中）
  const negotiations6 = [
    {
      roundNumber: 1,
      sellerAskingPrice: 200000,
      ourOfferPrice: 180000,
      negotiationResult: 'CONTINUING',
      notes: '卖方要20万，我方报价18万，待回复',
      contactName: '李女士',
      contactPhone: '13900139002'
    }
  ];

  for (const [index, neg] of negotiations6.entries()) {
    await prisma.negotiation.upsert({
      where: { id: `neg-${vehicle6.id}-r${index + 1}` },
      update: {},
      create: {
        id: `neg-${vehicle6.id}-r${index + 1}`,
        vehicleId: vehicle6.id,
        createdById: processor.id,
        ...neg
      }
    });
  }

  console.log('议价记录创建完成');

  // 为车辆 3 创建维修订单
  const repairOrder1 = await prisma.repairOrder.upsert({
    where: { orderNumber: 'RO-2024-0001' },
    update: {},
    create: {
      orderNumber: 'RO-2024-0001',
      vehicleId: vehicle3.id,
      createdById: processor.id,
      description: '整备维修 - 玻璃更换 + 保养',
      category: 'MECHANICAL',
      estimatedCost: 6600,
      actualCost: 6800,
      status: 'IN_PROGRESS',
      assignedTo: '王师傅'
    }
  });

  // 维修项目
  const repairItems1 = [
    { name: '前挡风玻璃更换', description: '福耀玻璃', quantity: 1, unitPrice: 2000, totalPrice: 2000, isCompleted: true },
    { name: '左后尾灯更换', description: '原厂件', quantity: 1, unitPrice: 600, totalPrice: 600, isCompleted: true },
    { name: '火花塞更换', description: 'NGK双铱金', quantity: 4, unitPrice: 200, totalPrice: 800, isCompleted: false },
    { name: '变速箱油更换', description: 'CVT专用油', quantity: 1, unitPrice: 1200, totalPrice: 1200, isCompleted: false },
    { name: '座椅真皮重包', description: '超纤皮', quantity: 1, unitPrice: 2500, totalPrice: 2500, isCompleted: false }
  ];

  for (const [index, item] of repairItems1.entries()) {
    await prisma.repairItem.upsert({
      where: { id: `repair-item-${repairOrder1.id}-${index}` },
      update: {},
      create: {
        id: `repair-item-${repairOrder1.id}-${index}`,
        repairOrderId: repairOrder1.id,
        ...item
      }
    });
  }

  // 为车辆 1 创建已完成的维修订单
  const repairOrder2 = await prisma.repairOrder.upsert({
    where: { orderNumber: 'RO-2024-0002' },
    update: {},
    create: {
      orderNumber: 'RO-2024-0002',
      vehicleId: vehicle1.id,
      createdById: processor.id,
      description: '收购前整备',
      category: 'BODY',
      estimatedCost: 6500,
      actualCost: 6200,
      status: 'COMPLETED',
      assignedTo: '张师傅',
      startDate: new Date('2024-01-10'),
      completedDate: new Date('2024-01-15')
    }
  });

  const repairItems2 = [
    { name: '左前翼子板钣金喷漆', quantity: 1, unitPrice: 1500, totalPrice: 1500, isCompleted: true },
    { name: '后保险杠更换', quantity: 1, unitPrice: 800, totalPrice: 800, isCompleted: true },
    { name: '机油机滤更换', quantity: 1, unitPrice: 500, totalPrice: 500, isCompleted: true },
    { name: '四条轮胎更换', quantity: 4, unitPrice: 800, totalPrice: 3200, isCompleted: true },
    { name: '全车精洗', quantity: 1, unitPrice: 200, totalPrice: 200, isCompleted: true }
  ];

  for (const [index, item] of repairItems2.entries()) {
    await prisma.repairItem.upsert({
      where: { id: `repair-item-${repairOrder2.id}-${index}` },
      update: {},
      create: {
        id: `repair-item-${repairOrder2.id}-${index}`,
        repairOrderId: repairOrder2.id,
        ...item
      }
    });
  }

  console.log('维修订单创建完成');

  // 创建费用记录
  const expenses = [
    { vehicleId: vehicle1.id, expenseType: 'REPAIR', description: '维修整备费用', amount: 6200, isReimbursed: true, reimbursedAt: new Date('2024-01-20'), createdBy: processor.id },
    { vehicleId: vehicle1.id, expenseType: 'INSURANCE', description: '交强险过户', amount: 950, isReimbursed: true, reimbursedAt: new Date('2024-01-20'), createdBy: processor.id },
    { vehicleId: vehicle1.id, expenseType: 'TRANSPORTATION', description: '拖车费用', amount: 300, isReimbursed: true, reimbursedAt: new Date('2024-01-20'), createdBy: processor.id },
    { vehicleId: vehicle3.id, expenseType: 'REPAIR', description: '维修预付款', amount: 3000, isReimbursed: false, createdBy: processor.id },
    { vehicleId: vehicle3.id, expenseType: 'DOCUMENTATION', description: '年审费用', amount: 400, isReimbursed: false, createdBy: processor.id }
  ];

  for (const [index, expense] of expenses.entries()) {
    await prisma.expense.upsert({
      where: { id: `expense-${index}` },
      update: {},
      create: {
        id: `expense-${index}`,
        ...expense
      }
    });
  }

  console.log('费用记录创建完成');

  // 创建审计日志
  const audits = [
    { vehicleId: vehicle1.id, userId: processor.id, action: 'CREATE', entityType: 'Vehicle', entityId: vehicle1.id, description: '创建车辆档案' },
    { vehicleId: vehicle1.id, userId: processor.id, action: 'UPDATE', entityType: 'Vehicle', entityId: vehicle1.id, description: '完成车辆检测' },
    { vehicleId: vehicle1.id, userId: processor.id, action: 'CREATE', entityType: 'Valuation', entityId: valuation1.id, description: '提交估价单，报价13万' },
    { vehicleId: vehicle1.id, userId: reviewer.id, action: 'APPROVE', entityType: 'Valuation', entityId: valuation1.id, description: '审核通过估价单' },
    { vehicleId: vehicle1.id, userId: processor.id, action: 'NEGOTIATE', entityType: 'Negotiation', entityId: `neg-${vehicle1.id}-r1`, description: '第一轮议价：卖方14.5万，我方12.8万' },
    { vehicleId: vehicle1.id, userId: processor.id, action: 'NEGOTIATE', entityType: 'Negotiation', entityId: `neg-${vehicle1.id}-r2`, description: '第二轮议价：卖方14.2万，还价13.5万' },
    { vehicleId: vehicle1.id, userId: processor.id, action: 'NEGOTIATE', entityType: 'Negotiation', entityId: `neg-${vehicle1.id}-r3`, description: '第三轮议价：达成协议13.2万' },
    { vehicleId: vehicle1.id, userId: processor.id, action: 'PURCHASE', entityType: 'Vehicle', entityId: vehicle1.id, description: '车辆收购完成，价格132000元' },
    { vehicleId: vehicle1.id, userId: processor.id, action: 'COMPLETE', entityType: 'Vehicle', entityId: vehicle1.id, description: '车辆售出，售价142000元' },
    { vehicleId: vehicle2.id, userId: processor.id, action: 'CREATE', entityType: 'Vehicle', entityId: vehicle2.id, description: '创建车辆档案' },
    { vehicleId: vehicle2.id, userId: processor.id, action: 'CREATE', entityType: 'Valuation', entityId: valuation2.id, description: '提交估价单，报价24.5万，待审核' },
    { vehicleId: vehicle4.id, userId: processor.id, action: 'UPDATE', entityType: 'Vehicle', entityId: vehicle4.id, description: '标记为异常单：里程疑似调表' },
    { vehicleId: vehicle6.id, userId: processor.id, action: 'NEGOTIATE', entityType: 'Negotiation', entityId: `neg-${vehicle6.id}-r1`, description: '第一轮议价进行中' }
  ];

  for (const [index, audit] of audits.entries()) {
    await prisma.auditLog.upsert({
      where: { id: `audit-${index}` },
      update: {},
      create: {
        id: `audit-${index}`,
        ...audit
      }
    });
  }

  console.log('审计日志创建完成');
  console.log('种子数据完成！');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
