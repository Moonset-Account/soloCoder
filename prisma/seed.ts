import { PrismaClient, UserRole, Priority, WorkOrderStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('开始播种数据库...');

  const hashedPassword = await bcrypt.hash('password123', 10);

  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: 'student@demo.com' },
      update: {},
      create: {
        email: 'student@demo.com',
        name: '张三',
        passwordHash: hashedPassword,
        role: UserRole.STUDENT,
        phone: '13800138001',
      },
    }),
    prisma.user.upsert({
      where: { email: 'student2@demo.com' },
      update: {},
      create: {
        email: 'student2@demo.com',
        name: '李四',
        passwordHash: hashedPassword,
        role: UserRole.STUDENT,
        phone: '13800138002',
      },
    }),
    prisma.user.upsert({
      where: { email: 'dorm@demo.com' },
      update: {},
      create: {
        email: 'dorm@demo.com',
        name: '王宿管',
        passwordHash: hashedPassword,
        role: UserRole.DORM_MANAGER,
        phone: '13800138003',
      },
    }),
    prisma.user.upsert({
      where: { email: 'leader@demo.com' },
      update: {},
      create: {
        email: 'leader@demo.com',
        name: '赵班长',
        passwordHash: hashedPassword,
        role: UserRole.TEAM_LEADER,
        phone: '13800138004',
      },
    }),
    prisma.user.upsert({
      where: { email: 'worker@demo.com' },
      update: {},
      create: {
        email: 'worker@demo.com',
        name: '孙师傅',
        passwordHash: hashedPassword,
        role: UserRole.MAINTENANCE_WORKER,
        phone: '13800138005',
      },
    }),
    prisma.user.upsert({
      where: { email: 'worker2@demo.com' },
      update: {},
      create: {
        email: 'worker2@demo.com',
        name: '周师傅',
        passwordHash: hashedPassword,
        role: UserRole.MAINTENANCE_WORKER,
        phone: '13800138006',
      },
    }),
    prisma.user.upsert({
      where: { email: 'warehouse@demo.com' },
      update: {},
      create: {
        email: 'warehouse@demo.com',
        name: '吴仓管',
        passwordHash: hashedPassword,
        role: UserRole.WAREHOUSE_MANAGER,
        phone: '13800138007',
      },
    }),
  ]);

  console.log('用户创建完成');

  const buildings = await Promise.all([
    prisma.building.upsert({
      where: { code: 'BLD-001' },
      update: {},
      create: {
        name: '1号学生公寓',
        code: 'BLD-001',
        campus: '东校区',
        floors: 6,
        description: '男生宿舍楼',
      },
    }),
    prisma.building.upsert({
      where: { code: 'BLD-002' },
      update: {},
      create: {
        name: '2号学生公寓',
        code: 'BLD-002',
        campus: '东校区',
        floors: 6,
        description: '女生宿舍楼',
      },
    }),
    prisma.building.upsert({
      where: { code: 'BLD-003' },
      update: {},
      create: {
        name: '3号教学楼',
        code: 'BLD-003',
        campus: '东校区',
        floors: 8,
        description: '主教学楼',
      },
    }),
  ]);

  console.log('楼栋创建完成');

  const locationsData: { buildingId: number; floor: number; name: string; roomNumber?: string }[] =
    [];
  buildings.forEach((building, buildingIndex) => {
    for (let floor = 1; floor <= building.floors; floor++) {
      for (let room = 1; room <= 10; room++) {
        const roomStr = String(room).padStart(2, '0');
        locationsData.push({
          buildingId: buildingIndex + 1,
          floor,
          name: `${floor}层${roomStr}室`,
          roomNumber: `${floor}${roomStr}`,
        });
      }
    }
  });

  const locations = [];
  for (const loc of locationsData) {
    const location = await prisma.location.upsert({
      where: {
        buildingId_floor_roomNumber: {
          buildingId: buildings[loc.buildingId - 1].id,
          floor: loc.floor,
          roomNumber: loc.roomNumber,
        },
      },
      update: {},
      create: {
        buildingId: buildings[loc.buildingId - 1].id,
        floor: loc.floor,
        name: loc.name,
        roomNumber: loc.roomNumber,
      },
    });
    locations.push(location);
  }

  console.log('位置创建完成');

  const parts = await Promise.all([
    prisma.part.upsert({
      where: { sku: 'ELEC-001' },
      update: {},
      create: {
        sku: 'ELEC-001',
        name: 'LED灯泡',
        category: '电器',
        unit: '个',
        currentStock: 50,
        minStock: 10,
        maxStock: 100,
      },
    }),
    prisma.part.upsert({
      where: { sku: 'ELEC-002' },
      update: {},
      create: {
        sku: 'ELEC-002',
        name: '日光灯管',
        category: '电器',
        unit: '根',
        currentStock: 30,
        minStock: 5,
        maxStock: 50,
      },
    }),
    prisma.part.upsert({
      where: { sku: 'PLMB-001' },
      update: {},
      create: {
        sku: 'PLMB-001',
        name: '水龙头',
        category: '水暖',
        unit: '个',
        currentStock: 25,
        minStock: 5,
        maxStock: 50,
      },
    }),
    prisma.part.upsert({
      where: { sku: 'PLMB-002' },
      update: {},
      create: {
        sku: 'PLMB-002',
        name: '水管接头',
        category: '水暖',
        unit: '个',
        currentStock: 40,
        minStock: 10,
        maxStock: 80,
      },
    }),
    prisma.part.upsert({
      where: { sku: 'FURN-001' },
      update: {},
      create: {
        sku: 'FURN-001',
        name: '门锁',
        category: '家具',
        unit: '把',
        currentStock: 20,
        minStock: 5,
        maxStock: 30,
      },
    }),
    prisma.part.upsert({
      where: { sku: 'FURN-002' },
      update: {},
      create: {
        sku: 'FURN-002',
        name: '椅子螺丝',
        category: '家具',
        unit: '包',
        currentStock: 15,
        minStock: 5,
        maxStock: 30,
      },
    }),
  ]);

  console.log('备件创建完成');

  const workOrders = await Promise.all([
    prisma.workOrder.create({
      data: {
        title: '宿舍灯不亮了',
        description: '302宿舍的主灯不亮了，已经检查过灯泡，应该是电路问题。',
        category: '电器',
        status: WorkOrderStatus.PENDING,
        priority: Priority.MEDIUM,
        creatorId: users[0].id,
        buildingId: buildings[0].id,
        locationId: locations[21].id,
        contactPhone: '13800138001',
      },
    }),
    prisma.workOrder.create({
      data: {
        title: '卫生间漏水',
        description: '卫生间淋浴区水龙头一直滴水，已尝试拧紧但没有效果。',
        category: '水暖',
        status: WorkOrderStatus.IN_PROGRESS,
        priority: Priority.HIGH,
        creatorId: users[1].id,
        assigneeId: users[4].id,
        buildingId: buildings[1].id,
        locationId: locations[2 * 6 + 3].id,
        contactPhone: '13800138002',
      },
    }),
    prisma.workOrder.create({
      data: {
        title: '椅子松动',
        description: '宿舍的椅子螺丝松了，坐着摇晃。',
        category: '家具',
        status: WorkOrderStatus.COMPLETED,
        priority: Priority.LOW,
        creatorId: users[0].id,
        assigneeId: users[5].id,
        buildingId: buildings[0].id,
        locationId: locations[21].id,
        contactPhone: '13800138001',
      },
    }),
  ]);

  for (const order of workOrders) {
    await prisma.workOrderTimeline.create({
      data: {
        workOrderId: order.id,
        status: order.status,
        userId: order.creatorId,
        description: '工单已创建',
      },
    });
  }

  console.log('工单创建完成');
  console.log('数据库播种完成！');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
