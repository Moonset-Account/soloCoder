import { PrismaClient, Role, MachineStatus, MaterialType, Priority, TaskStatus } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  await prisma.taskLog.deleteMany()
  await prisma.task.deleteMany()
  await prisma.material.deleteMany()
  await prisma.machine.deleteMany()
  await prisma.user.deleteMany()

  const admin = await prisma.user.create({
    data: {
      name: '管理员',
      email: 'admin@example.com',
      role: Role.ADMIN,
    },
  })

  const worker1 = await prisma.user.create({
    data: {
      name: '张三',
      email: 'zhangsan@example.com',
      role: Role.WORKER,
    },
  })

  const worker2 = await prisma.user.create({
    data: {
      name: '李四',
      email: 'lisi@example.com',
      role: Role.WORKER,
    },
  })

  const machine1 = await prisma.machine.create({
    data: {
      name: '喷绘机-A1',
      model: 'HP DesignJet Z6',
      status: MachineStatus.IDLE,
      maxWidth: 1.6,
      maxLength: 50,
    },
  })

  const machine2 = await prisma.machine.create({
    data: {
      name: '喷绘机-A2',
      model: 'Epson SureColor S80600',
      status: MachineStatus.RUNNING,
      maxWidth: 1.8,
      maxLength: 100,
    },
  })

  const machine3 = await prisma.machine.create({
    data: {
      name: '喷绘机-B1',
      model: 'Canon imagePROGRAF',
      status: MachineStatus.MAINTENANCE,
      maxWidth: 1.5,
      maxLength: 50,
    },
  })

  const material1 = await prisma.material.create({
    data: {
      name: '户外背胶PP',
      type: MaterialType.VINYL,
      color: '白色',
      width: 1.52,
      totalLength: 100,
      usedLength: 35.5,
    },
  })

  const material2 = await prisma.material.create({
    data: {
      name: '520灯布',
      type: MaterialType.BANNER,
      color: '白色',
      width: 1.8,
      totalLength: 200,
      usedLength: 88.2,
    },
  })

  const material3 = await prisma.material.create({
    data: {
      name: '油画布',
      type: MaterialType.CANVAS,
      color: '米白',
      width: 1.27,
      totalLength: 50,
      usedLength: 12.8,
    },
  })

  const material4 = await prisma.material.create({
    data: {
      name: '反光膜',
      type: MaterialType.REFLECTIVE,
      color: '白色',
      width: 1.22,
      totalLength: 45.7,
      usedLength: 8.3,
    },
  })

  const tasks = [
    {
      taskNumber: 'T20240501001',
      customerName: '万科地产',
      materialId: material1.id,
      machineId: machine1.id,
      width: 1.2,
      length: 3.5,
      quantity: 5,
      priority: Priority.HIGH,
      status: TaskStatus.PRINTING,
      assignedToId: worker1.id,
      startedAt: new Date(Date.now() - 3600000),
      orderIndex: 0,
    },
    {
      taskNumber: 'T20240501002',
      customerName: '华为旗舰店',
      materialId: material2.id,
      machineId: machine2.id,
      width: 1.5,
      length: 8.0,
      quantity: 2,
      priority: Priority.URGENT,
      status: TaskStatus.QUEUED,
      assignedToId: worker2.id,
      orderIndex: 1,
    },
    {
      taskNumber: 'T20240501003',
      customerName: '星巴克咖啡',
      materialId: material1.id,
      machineId: machine1.id,
      width: 0.8,
      length: 2.0,
      quantity: 10,
      priority: Priority.NORMAL,
      status: TaskStatus.QUEUED,
      orderIndex: 2,
    },
    {
      taskNumber: 'T20240501004',
      customerName: '特斯拉展厅',
      materialId: material3.id,
      machineId: null,
      width: 1.0,
      length: 1.5,
      quantity: 3,
      priority: Priority.LOW,
      status: TaskStatus.PENDING,
      orderIndex: 3,
    },
    {
      taskNumber: 'T20240501005',
      customerName: '交通局',
      materialId: material4.id,
      machineId: machine1.id,
      width: 0.6,
      length: 1.2,
      quantity: 50,
      priority: Priority.HIGH,
      status: TaskStatus.QUALITY_CHECK,
      assignedToId: worker1.id,
      startedAt: new Date(Date.now() - 7200000),
      completedAt: new Date(Date.now() - 1800000),
      orderIndex: 4,
    },
    {
      taskNumber: 'T20240501006',
      customerName: '万达广场',
      materialId: material2.id,
      machineId: machine2.id,
      width: 1.8,
      length: 15.0,
      quantity: 1,
      priority: Priority.NORMAL,
      status: TaskStatus.COMPLETED,
      assignedToId: worker2.id,
      startedAt: new Date(Date.now() - 86400000),
      completedAt: new Date(Date.now() - 72000000),
      orderIndex: 5,
    },
    {
      taskNumber: 'T20240501007',
      customerName: '肯德基',
      materialId: material1.id,
      machineId: machine1.id,
      width: 1.0,
      length: 2.5,
      quantity: 8,
      priority: Priority.NORMAL,
      status: TaskStatus.ERROR,
      assignedToId: worker1.id,
      startedAt: new Date(Date.now() - 14400000),
      orderIndex: 6,
      notes: '喷头堵塞，需要维修',
    },
  ]

  for (const task of tasks) {
    await prisma.task.create({ data: task })
  }

  console.log('✅ 种子数据创建成功!')
  console.log('👤 管理员账号: admin@example.com')
  console.log('👤 普通用户: zhangsan@example.com, lisi@example.com')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
