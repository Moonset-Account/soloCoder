import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 开始清理旧数据...");
  
  await prisma.processLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.pickupInfo.deleteMany();
  await prisma.task.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();
  
  console.log("✅ 数据清理完成");

  console.log("🔨 开始创建用户...");

  const admin = await prisma.user.create({
    data: {
      name: "张经理",
      email: "admin@printshop.com",
      role: "ADMIN",
    },
  });

  const worker1 = await prisma.user.create({
    data: {
      name: "李设计",
      email: "worker1@printshop.com",
      role: "EXECUTOR",
    },
  });

  const worker2 = await prisma.user.create({
    data: {
      name: "王印刷",
      email: "worker2@printshop.com",
      role: "EXECUTOR",
    },
  });

  const worker3 = await prisma.user.create({
    data: {
      name: "赵后工",
      email: "worker3@printshop.com",
      role: "EXECUTOR",
    },
  });

  console.log("✅ 用户创建完成");
  console.log("🔨 开始创建客户...");

  const customer1 = await prisma.customer.create({
    data: {
      name: "北京科技有限公司",
      phone: "13800138001",
      email: "contact@techcorp.com",
    },
  });

  const customer2 = await prisma.customer.create({
    data: {
      name: "阳光设计工作室",
      phone: "13900139002",
      email: "info@sunshinedesign.com",
    },
  });

  const customer3 = await prisma.customer.create({
    data: {
      name: "陈先生",
      phone: "13700137003",
      email: "chen@example.com",
    },
  });

  console.log("✅ 客户创建完成");
  console.log("🔨 开始创建订单...");

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfter = new Date(today);
  dayAfter.setDate(dayAfter.getDate() + 3);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const twoDaysAgo = new Date(today);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  await prisma.order.create({
    data: {
      orderNumber: "ORDER-2024001",
      customerId: customer1.id,
      title: "2024年度宣传册设计印刷",
      description: "包含公司简介、产品介绍、案例展示等内容，共24页",
      specifications: "A4尺寸，铜版纸157g，封面200g，骑马订",
      quantity: 500,
      unitPrice: 12.5,
      totalPrice: 6250,
      status: "IN_PRODUCTION",
      priority: 2,
      dueDate: tomorrow,
      tasks: {
        create: [
          {
            processType: "DESIGN",
            status: "COMPLETED",
            assigneeId: worker1.id,
            estimatedTime: 480,
            actualTime: 420,
            startedAt: twoDaysAgo,
            completedAt: yesterday,
            sequence: 1,
          },
          {
            processType: "PRINTING",
            status: "IN_PROGRESS",
            assigneeId: worker2.id,
            estimatedTime: 180,
            startedAt: yesterday,
            sequence: 2,
          },
          {
            processType: "CUTTING",
            status: "PENDING",
            estimatedTime: 60,
            sequence: 3,
          },
          {
            processType: "BINDING",
            status: "PENDING",
            assigneeId: worker3.id,
            estimatedTime: 120,
            sequence: 4,
          },
          {
            processType: "QC",
            status: "PENDING",
            estimatedTime: 30,
            sequence: 5,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: "ORDER-2024002",
      customerId: customer2.id,
      title: "品牌海报系列",
      description: "5张不同设计的宣传海报",
      specifications: "A0尺寸，相纸，覆膜",
      quantity: 10,
      unitPrice: 280,
      totalPrice: 2800,
      status: "PENDING",
      priority: 1,
      dueDate: dayAfter,
      tasks: {
        create: [
          {
            processType: "DESIGN",
            status: "PENDING",
            estimatedTime: 600,
            sequence: 1,
          },
          {
            processType: "PRINTING",
            status: "PENDING",
            estimatedTime: 60,
            sequence: 2,
          },
          {
            processType: "QC",
            status: "PENDING",
            estimatedTime: 20,
            sequence: 3,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: "ORDER-2024003",
      customerId: customer3.id,
      title: "个人名片印刷",
      description: "双面彩色名片",
      specifications: "标准名片尺寸，铜版纸250g，覆哑膜",
      quantity: 200,
      unitPrice: 0.35,
      totalPrice: 70,
      status: "READY",
      priority: 0,
      dueDate: yesterday,
      pickupInfo: {
        create: {
          status: "NOTIFIED",
          notifiedAt: yesterday,
          pickupCode: "PK-003-2024",
        },
      },
      tasks: {
        create: [
          {
            processType: "DESIGN",
            status: "COMPLETED",
            assigneeId: worker1.id,
            estimatedTime: 60,
            actualTime: 45,
            sequence: 1,
          },
          {
            processType: "PRINTING",
            status: "COMPLETED",
            assigneeId: worker2.id,
            estimatedTime: 15,
            actualTime: 12,
            sequence: 2,
          },
          {
            processType: "CUTTING",
            status: "COMPLETED",
            assigneeId: worker3.id,
            estimatedTime: 10,
            actualTime: 8,
            sequence: 3,
          },
          {
            processType: "QC",
            status: "COMPLETED",
            estimatedTime: 5,
            actualTime: 5,
            sequence: 4,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      orderNumber: "ORDER-2024004",
      customerId: customer1.id,
      title: "产品包装盒定制",
      description: "电子产品包装盒设计制作",
      specifications: "白卡纸盒，彩色印刷，烫金工艺",
      quantity: 1000,
      unitPrice: 3.8,
      totalPrice: 3800,
      status: "COMPLETED",
      priority: 1,
      dueDate: twoDaysAgo,
      pickupInfo: {
        create: {
          status: "PICKED_UP",
          notifiedAt: twoDaysAgo,
          acknowledgedAt: twoDaysAgo,
          pickedUpAt: yesterday,
          pickupCode: "PK-004-2024",
          customerNotes: "已确认收货，质量很好",
        },
      },
      tasks: {
        create: [
          {
            processType: "DESIGN",
            status: "COMPLETED",
            assigneeId: worker1.id,
            estimatedTime: 360,
            actualTime: 320,
            sequence: 1,
          },
          {
            processType: "PRINTING",
            status: "COMPLETED",
            assigneeId: worker2.id,
            estimatedTime: 120,
            actualTime: 130,
            sequence: 2,
          },
          {
            processType: "CUTTING",
            status: "COMPLETED",
            assigneeId: worker3.id,
            estimatedTime: 90,
            actualTime: 85,
            sequence: 3,
          },
          {
            processType: "PACKAGING",
            status: "COMPLETED",
            assigneeId: worker3.id,
            estimatedTime: 60,
            actualTime: 55,
            sequence: 4,
          },
          {
            processType: "QC",
            status: "COMPLETED",
            estimatedTime: 20,
            actualTime: 18,
            sequence: 5,
          },
        ],
      },
    },
  });

  console.log("✅ 订单创建完成");
  console.log("\n🎉 种子数据已成功创建！");
  console.log("\n📋 测试账号：");
  console.log("   - 管理员：admin@printshop.com");
  console.log("   - 设计员：worker1@printshop.com");
  console.log("   - 印刷员：worker2@printshop.com");
  console.log("   - 后工：worker3@printshop.com");
}

main()
  .catch((e) => {
    console.error("❌ 种子数据创建失败：", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
