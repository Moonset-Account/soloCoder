import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("开始清理旧数据...");
  await prisma.stockChange.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.receiptItem.deleteMany();
  await prisma.receipt.deleteMany();
  await prisma.batch.deleteMany();
  await prisma.stock.deleteMany();
  await prisma.material.deleteMany();
  await prisma.user.deleteMany();

  console.log("创建用户...");
  const users = await prisma.user.createManyAndReturn({
    data: [
      {
        username: "admin",
        name: "张厂长",
        role: "ADMIN",
        password: "admin123",
      },
      {
        username: "warehouse",
        name: "李仓管",
        role: "WAREHOUSE",
        password: "warehouse123",
      },
      {
        username: "operator",
        name: "王师傅",
        role: "OPERATOR",
        password: "operator123",
      },
    ],
  });

  console.log("创建材料...");
  const materials = await prisma.material.createManyAndReturn({
    data: [
      {
        code: "MAT-001",
        name: "45号钢棒 Φ50",
        category: "STEEL",
        unit: "kg",
        unitPrice: 15.5,
        safetyStock: 200,
        maxStock: 1000,
        description: "优质45号碳素结构钢",
        alternativeIds: "[]",
      },
      {
        code: "MAT-002",
        name: "P20模具钢",
        category: "STEEL",
        unit: "kg",
        unitPrice: 45.0,
        safetyStock: 100,
        maxStock: 500,
        description: "预硬型塑料模具钢",
        alternativeIds: "[]",
      },
      {
        code: "MAT-003",
        name: "6061铝板 10mm",
        category: "ALUMINUM",
        unit: "kg",
        unitPrice: 28.8,
        safetyStock: 150,
        maxStock: 800,
        description: "6061-T6铝合金板",
        alternativeIds: "[]",
      },
      {
        code: "MAT-004",
        name: "H59黄铜棒",
        category: "COPPER",
        unit: "kg",
        unitPrice: 65.0,
        safetyStock: 80,
        maxStock: 400,
        description: "H59黄铜棒料",
        alternativeIds: "[]",
      },
      {
        code: "MAT-005",
        name: "PA66+GF30尼龙",
        category: "PLASTIC",
        unit: "kg",
        unitPrice: 32.0,
        safetyStock: 100,
        maxStock: 500,
        description: "增强尼龙颗粒",
        alternativeIds: "[]",
      },
      {
        code: "MAT-006",
        name: "M12内六角螺丝",
        category: "MOLD_PARTS",
        unit: "颗",
        unitPrice: 1.2,
        safetyStock: 500,
        maxStock: 2000,
        description: "12.9级高强度螺丝",
        alternativeIds: "[]",
      },
      {
        code: "MAT-007",
        name: "D10立铣刀",
        category: "CUTTING_TOOLS",
        unit: "支",
        unitPrice: 120.0,
        safetyStock: 20,
        maxStock: 100,
        description: "整体硬质合金铣刀",
        alternativeIds: "[]",
      },
      {
        code: "MAT-008",
        name: "防锈乳化油",
        category: "LUBRICANTS",
        unit: "桶",
        unitPrice: 280.0,
        safetyStock: 5,
        maxStock: 20,
        description: "金属加工切削液",
        alternativeIds: "[]",
      },
    ],
  });

  console.log("创建批次...");
  const now = new Date();
  const batches = await prisma.batch.createManyAndReturn({
    data: [
      {
        batchNo: "B-202401-001",
        materialId: materials[0].id,
        quantity: 500,
        remainingQty: 500,
        inboundDate: new Date(now.getFullYear(), 0, 15),
        supplier: "宝钢集团",
        status: "IN_STOCK",
        location: "A-01-01",
        remark: "首批入库",
      },
      {
        batchNo: "B-202401-002",
        materialId: materials[0].id,
        quantity: 300,
        remainingQty: 50,
        inboundDate: new Date(now.getFullYear(), 0, 20),
        supplier: "宝钢集团",
        status: "LOW_STOCK",
        location: "A-01-02",
        remark: "余量不足",
      },
      {
        batchNo: "B-202402-001",
        materialId: materials[1].id,
        quantity: 200,
        remainingQty: 200,
        inboundDate: new Date(now.getFullYear(), 1, 10),
        supplier: "抚顺特钢",
        status: "IN_STOCK",
        location: "A-02-01",
      },
      {
        batchNo: "B-202402-002",
        materialId: materials[2].id,
        quantity: 400,
        remainingQty: 380,
        inboundDate: new Date(now.getFullYear(), 1, 15),
        supplier: "西南铝业",
        status: "IN_STOCK",
        location: "B-01-01",
      },
      {
        batchNo: "B-202403-001",
        materialId: materials[3].id,
        quantity: 150,
        remainingQty: 150,
        inboundDate: new Date(now.getFullYear(), 2, 5),
        expiryDate: new Date(now.getFullYear() + 1, 2, 5),
        supplier: "洛阳铜业",
        status: "IN_STOCK",
        location: "C-01-01",
      },
      {
        batchNo: "B-202403-002",
        materialId: materials[4].id,
        quantity: 0,
        remainingQty: 0,
        inboundDate: new Date(now.getFullYear(), 2, 10),
        supplier: "巴斯夫",
        status: "OUT_OF_STOCK",
        location: "D-01-01",
        remark: "已用完待补货",
      },
      {
        batchNo: "B-202403-003",
        materialId: materials[5].id,
        quantity: 1500,
        remainingQty: 1500,
        inboundDate: new Date(now.getFullYear(), 2, 15),
        supplier: "东明螺丝",
        status: "IN_STOCK",
        location: "E-01-01",
      },
      {
        batchNo: "B-202404-001",
        materialId: materials[6].id,
        quantity: 10,
        remainingQty: 10,
        inboundDate: new Date(now.getFullYear(), 3, 1),
        expiryDate: new Date(now.getFullYear(), 4, 15),
        supplier: "山特维克",
        status: "IN_STOCK",
        location: "F-01-01",
        remark: "即将过期",
      },
      {
        batchNo: "B-202404-002",
        materialId: materials[7].id,
        quantity: 3,
        remainingQty: 3,
        inboundDate: new Date(now.getFullYear(), 3, 5),
        supplier: "美孚",
        status: "LOW_STOCK",
        location: "G-01-01",
        remark: "库存偏低",
      },
    ],
  });

  console.log("创建库存...");
  const stocksData = materials.map((m) => {
    const relatedBatches = batches.filter((b) => b.materialId === m.id);
    const totalQty = relatedBatches.reduce((sum, b) => sum + b.remainingQty, 0);
    return {
      materialId: m.id,
      totalQty,
      availableQty: totalQty,
      reservedQty: 0,
      lastCountAt: new Date(),
    };
  });
  await prisma.stock.createMany({ data: stocksData });

  console.log("创建领料单据...");
  const receipts = await prisma.receipt.createManyAndReturn({
    data: [
      {
        receiptNo: "R-202404-001",
        title: "模具A-001生产领料",
        operatorId: users[2].id,
        department: "模具车间",
        machineNo: "CNC-01",
        purpose: "汽车注塑模具生产",
        status: "COMPLETED",
        totalQuantity: 60,
        submitTime: new Date(now.getFullYear(), 3, 10, 9, 0),
        approveTime: new Date(now.getFullYear(), 3, 10, 10, 0),
        completeTime: new Date(now.getFullYear(), 3, 10, 11, 0),
      },
      {
        receiptNo: "R-202404-002",
        title: "日常维护领料",
        operatorId: users[2].id,
        department: "维修组",
        purpose: "设备维护保养",
        status: "APPROVED",
        totalQuantity: 15,
        submitTime: new Date(now.getFullYear(), 3, 12, 14, 0),
        approveTime: new Date(now.getFullYear(), 3, 12, 15, 0),
      },
      {
        receiptNo: "R-202404-003",
        title: "试模材料领料",
        operatorId: users[2].id,
        department: "研发部",
        machineNo: "CNC-03",
        purpose: "新产品试模",
        status: "SUBMITTED",
        totalQuantity: 30,
        submitTime: new Date(now.getFullYear(), 3, 15, 8, 30),
      },
      {
        receiptNo: "R-202404-004",
        title: "紧急补料申请",
        operatorId: users[2].id,
        department: "模具车间",
        purpose: "生产加急",
        status: "REJECTED",
        totalQuantity: 100,
        submitTime: new Date(now.getFullYear(), 3, 13, 16, 0),
        rejectReason: "库存不足，请走采购流程",
      },
      {
        receiptNo: "R-202404-005",
        title: "批次B-202401-002消耗",
        operatorId: users[2].id,
        department: "模具车间",
        machineNo: "CNC-02",
        purpose: "常规生产",
        status: "COMPLETED",
        totalQuantity: 250,
        submitTime: new Date(now.getFullYear(), 3, 8, 10, 0),
        approveTime: new Date(now.getFullYear(), 3, 8, 10, 30),
        completeTime: new Date(now.getFullYear(), 3, 8, 11, 0),
      },
    ],
  });

  console.log("创建单据明细...");
  await prisma.receiptItem.createMany({
    data: [
      {
        receiptId: receipts[0].id,
        materialId: materials[0].id,
        batchId: batches[1].id,
        requestedQty: 50,
        actualQty: 50,
        unitPrice: 15.5,
      },
      {
        receiptId: receipts[0].id,
        materialId: materials[6].id,
        batchId: batches[7].id,
        requestedQty: 10,
        actualQty: 10,
        unitPrice: 120.0,
      },
      {
        receiptId: receipts[1].id,
        materialId: materials[5].id,
        batchId: batches[6].id,
        requestedQty: 15,
        actualQty: 15,
        unitPrice: 1.2,
      },
      {
        receiptId: receipts[2].id,
        materialId: materials[1].id,
        batchId: batches[2].id,
        requestedQty: 30,
        unitPrice: 45.0,
      },
      {
        receiptId: receipts[3].id,
        materialId: materials[4].id,
        requestedQty: 100,
        unitPrice: 32.0,
      },
      {
        receiptId: receipts[4].id,
        materialId: materials[0].id,
        batchId: batches[1].id,
        requestedQty: 250,
        actualQty: 250,
        unitPrice: 15.5,
      },
    ],
  });

  console.log("创建库存变更记录...");
  await prisma.stockChange.createMany({
    data: [
      {
        materialId: materials[0].id,
        batchId: batches[1].id,
        changeType: "OUTBOUND",
        quantity: 50,
        beforeQty: 300,
        afterQty: 250,
        operatorId: users[1].id,
        receiptId: receipts[0].id,
        remark: "模具A-001生产领料",
        createdAt: new Date(now.getFullYear(), 3, 10, 11, 0),
      },
      {
        materialId: materials[6].id,
        batchId: batches[7].id,
        changeType: "OUTBOUND",
        quantity: 10,
        beforeQty: 20,
        afterQty: 10,
        operatorId: users[1].id,
        receiptId: receipts[0].id,
        remark: "模具A-001生产领料",
        createdAt: new Date(now.getFullYear(), 3, 10, 11, 0),
      },
      {
        materialId: materials[5].id,
        batchId: batches[6].id,
        changeType: "OUTBOUND",
        quantity: 15,
        beforeQty: 1500,
        afterQty: 1485,
        operatorId: users[1].id,
        receiptId: receipts[1].id,
        remark: "日常维护领料",
        createdAt: new Date(now.getFullYear(), 3, 12, 15, 30),
      },
      {
        materialId: materials[0].id,
        batchId: batches[1].id,
        changeType: "OUTBOUND",
        quantity: 200,
        beforeQty: 250,
        afterQty: 50,
        operatorId: users[1].id,
        receiptId: receipts[4].id,
        remark: "批次消耗",
        createdAt: new Date(now.getFullYear(), 3, 8, 11, 0),
      },
      {
        materialId: materials[4].id,
        batchId: batches[5].id,
        changeType: "OUTBOUND",
        quantity: 300,
        beforeQty: 300,
        afterQty: 0,
        operatorId: users[1].id,
        remark: "耗尽",
        createdAt: new Date(now.getFullYear(), 2, 20, 10, 0),
      },
      {
        materialId: materials[0].id,
        batchId: batches[0].id,
        changeType: "INBOUND",
        quantity: 500,
        beforeQty: 0,
        afterQty: 500,
        operatorId: users[1].id,
        remark: "首单入库",
        createdAt: new Date(now.getFullYear(), 0, 15, 10, 0),
      },
      {
        materialId: materials[0].id,
        batchId: batches[1].id,
        changeType: "INBOUND",
        quantity: 300,
        beforeQty: 0,
        afterQty: 300,
        operatorId: users[1].id,
        remark: "补货入库",
        createdAt: new Date(now.getFullYear(), 0, 20, 14, 0),
      },
      {
        materialId: materials[2].id,
        changeType: "ADJUSTMENT",
        quantity: -10,
        beforeQty: 390,
        afterQty: 380,
        operatorId: users[1].id,
        remark: "盘点损耗调整",
        createdAt: new Date(now.getFullYear(), 3, 1, 16, 0),
      },
    ],
  });

  console.log("创建预警...");
  await prisma.alert.createMany({
    data: [
      {
        type: "LOW_STOCK",
        level: "WARNING",
        materialId: materials[0].id,
        title: "45号钢棒库存偏低",
        message: "批次 B-202401-002 剩余 50kg，已低于安全库存 200kg",
        value: 50,
        threshold: 200,
      },
      {
        type: "OUT_OF_STOCK",
        level: "CRITICAL",
        materialId: materials[4].id,
        title: "PA66尼龙缺货",
        message: "材料 PA66+GF30尼龙 库存已为 0，请及时采购",
        value: 0,
        threshold: 100,
      },
      {
        type: "LOW_STOCK",
        level: "WARNING",
        materialId: materials[7].id,
        title: "乳化油库存不足",
        message: "防锈乳化油库存仅 3 桶，低于安全库存 5 桶",
        value: 3,
        threshold: 5,
      },
      {
        type: "EXPIRING_SOON",
        level: "WARNING",
        materialId: materials[6].id,
        batchId: batches[7].id,
        title: "刀具即将过期",
        message: "批次 B-202404-001 的 D10立铣刀 将于 45 天后过期",
        value: 45,
        threshold: 60,
      },
      {
        type: "HIGH_CONSUMPTION",
        level: "INFO",
        materialId: materials[0].id,
        title: "45号钢高消耗",
        message: "本月45号钢消耗率较上月增加 35%，建议检查生产计划",
        value: 35,
        threshold: 20,
      },
      {
        type: "ABNORMAL_LOSS",
        level: "WARNING",
        materialId: materials[2].id,
        title: "铝材异常损耗",
        message: "6061铝板 4月盘点发现异常损耗 10kg，请核实",
        value: 10,
        threshold: 5,
      },
    ],
  });

  console.log("数据初始化完成！");
  console.log("用户列表:");
  console.log("  管理员: admin / admin123");
  console.log("  仓储:   warehouse / warehouse123");
  console.log("  执行:   operator / operator123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
