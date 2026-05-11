import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type Role = 'ADMIN' | 'STAFF';
type SessionStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
type AlertLevel = 'INFO' | 'WARNING' | 'DANGER';
type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';

const Role = {
  ADMIN: 'ADMIN' as Role,
  STAFF: 'STAFF' as Role
};

const SessionStatus = {
  SCHEDULED: 'SCHEDULED' as SessionStatus,
  IN_PROGRESS: 'IN_PROGRESS' as SessionStatus,
  COMPLETED: 'COMPLETED' as SessionStatus,
  CANCELLED: 'CANCELLED' as SessionStatus,
  NO_SHOW: 'NO_SHOW' as SessionStatus
};

const AlertLevel = {
  INFO: 'INFO' as AlertLevel,
  WARNING: 'WARNING' as AlertLevel,
  DANGER: 'DANGER' as AlertLevel
};

const AlertStatus = {
  OPEN: 'OPEN' as AlertStatus,
  ACKNOWLEDGED: 'ACKNOWLEDGED' as AlertStatus,
  RESOLVED: 'RESOLVED' as AlertStatus
};

async function main() {
  await prisma.alert.deleteMany();
  await prisma.session.deleteMany();
  await prisma.measurement.deleteMany();
  await prisma.member.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: {
      name: '张教练',
      email: 'admin@fitness.com',
      role: Role.ADMIN
    }
  });

  const staff = await prisma.user.create({
    data: {
      name: '李教练',
      email: 'staff@fitness.com',
      role: Role.STAFF
    }
  });

  const member1 = await prisma.member.create({
    data: {
      name: '王小明',
      gender: '男',
      phone: '13800138001',
      email: 'wangxm@example.com',
      totalSessions: 48,
      usedSessions: 18,
      notes: '目标：减脂增肌，有轻度高血压'
    }
  });

  const member2 = await prisma.member.create({
    data: {
      name: '刘婷婷',
      gender: '女',
      phone: '13800138002',
      email: 'liutt@example.com',
      totalSessions: 36,
      usedSessions: 12,
      notes: '产后恢复训练，注意腰部保护'
    }
  });

  const member3 = await prisma.member.create({
    data: {
      name: '陈志强',
      gender: '男',
      phone: '13800138003',
      email: 'chenzq@example.com',
      totalSessions: 24,
      usedSessions: 5,
      notes: '力量训练为主'
    }
  });

  const members = [member1, member2, member3];
  const users = [admin, staff];

  const measurementSeries = [
    { member: member1, startDate: new Date('2026-01-15'), measurements: [
      { heightCm: 175, weightKg: 85, bodyFatPct: 28, muscleMass: 58, waterPct: 48, bmr: 1780, bmi: 27.8, waistCm: 98, hipCm: 102, chestCm: 105, armCm: 35, thighCm: 58 },
      { heightCm: 175, weightKg: 83.5, bodyFatPct: 26.5, muscleMass: 59, waterPct: 49, bmr: 1790, bmi: 27.3, waistCm: 95, hipCm: 100, chestCm: 104, armCm: 35.5, thighCm: 57 },
      { heightCm: 175, weightKg: 82, bodyFatPct: 25, muscleMass: 60, waterPct: 50, bmr: 1800, bmi: 26.8, waistCm: 93, hipCm: 98, chestCm: 103, armCm: 36, thighCm: 56 },
      { heightCm: 175, weightKg: 80.5, bodyFatPct: 23.5, muscleMass: 61, waterPct: 51, bmr: 1810, bmi: 26.3, waistCm: 91, hipCm: 96, chestCm: 102, armCm: 36.5, thighCm: 55 },
      { heightCm: 175, weightKg: 79, bodyFatPct: 22, muscleMass: 62, waterPct: 52, bmr: 1820, bmi: 25.8, waistCm: 89, hipCm: 94, chestCm: 101, armCm: 37, thighCm: 54 }
    ]},
    { member: member2, startDate: new Date('2026-02-01'), measurements: [
      { heightCm: 165, weightKg: 68, bodyFatPct: 32, muscleMass: 42, waterPct: 45, bmr: 1350, bmi: 24.98, waistCm: 88, hipCm: 98, chestCm: 95, armCm: 28, thighCm: 54 },
      { heightCm: 165, weightKg: 67, bodyFatPct: 30.5, muscleMass: 43, waterPct: 46, bmr: 1360, bmi: 24.6, waistCm: 86, hipCm: 96, chestCm: 94, armCm: 28.5, thighCm: 53 },
      { heightCm: 165, weightKg: 66, bodyFatPct: 29, muscleMass: 44, waterPct: 47, bmr: 1370, bmi: 24.25, waistCm: 84, hipCm: 94, chestCm: 93, armCm: 29, thighCm: 52 }
    ]},
    { member: member3, startDate: new Date('2026-03-01'), measurements: [
      { heightCm: 180, weightKg: 75, bodyFatPct: 15, muscleMass: 65, waterPct: 58, bmr: 1850, bmi: 23.15, waistCm: 78, hipCm: 90, chestCm: 100, armCm: 38, thighCm: 56 },
      { heightCm: 180, weightKg: 76, bodyFatPct: 14, muscleMass: 67, waterPct: 59, bmr: 1870, bmi: 23.45, waistCm: 77, hipCm: 89, chestCm: 102, armCm: 39, thighCm: 57 }
    ]}
  ];

  for (const series of measurementSeries) {
    for (let i = 0; i < series.measurements.length; i++) {
      const measuredAt = new Date(series.startDate);
      measuredAt.setDate(measuredAt.getDate() + i * 14);

      await prisma.measurement.create({
        data: {
          memberId: series.member.id,
          userId: users[i % users.length].id,
          ...series.measurements[i],
          measuredAt
        }
      });
    }
  }

  const sessionTypes = ['力量训练', '有氧训练', '拉伸恢复', 'HIIT', '功能训练', '核心训练'];
  const trainers = ['张教练', '李教练', '王教练'];

  for (let i = 0; i < 25; i++) {
    const member = members[i % members.length];
    const scheduledAt = new Date('2026-04-01');
    scheduledAt.setDate(scheduledAt.getDate() + i * 2);

    let status = SessionStatus.SCHEDULED;
    let startedAt: Date | undefined = undefined;
    let completedAt: Date | undefined = undefined;

    if (i < 18) {
      status = SessionStatus.COMPLETED;
      startedAt = new Date(scheduledAt);
      startedAt.setHours(10, 0, 0, 0);
      completedAt = new Date(scheduledAt);
      completedAt.setHours(11, 0, 0, 0);
    } else if (i < 22) {
      status = SessionStatus.IN_PROGRESS;
      startedAt = new Date(scheduledAt);
      startedAt.setHours(10, 0, 0, 0);
    } else if (i === 22) {
      status = SessionStatus.CANCELLED;
    } else if (i === 23) {
      status = SessionStatus.NO_SHOW;
    }

    await prisma.session.create({
      data: {
        memberId: member.id,
        userId: users[i % users.length].id,
        trainerName: trainers[i % trainers.length],
        sessionType: sessionTypes[i % sessionTypes.length],
        notes: i % 3 === 0 ? '表现良好，继续保持' : '',
        status,
        scheduledAt,
        startedAt,
        completedAt
      }
    });
  }

  const alerts = [
    { member: member1, title: '体重快速下降', description: '近期体重下降过快，建议咨询医生', level: AlertLevel.WARNING, metric: 'weightKg', oldValue: 82, newValue: 79, changePct: -3.66 },
    { member: member1, title: '体脂率改善良好', description: '体脂率持续下降，训练效果明显', level: AlertLevel.INFO, metric: 'bodyFatPct', oldValue: 28, newValue: 22, changePct: -21.43 },
    { member: member2, title: '肌肉增长明显', description: '肌肉质量稳步提升，继续当前训练方案', level: AlertLevel.INFO, metric: 'muscleMass', oldValue: 42, newValue: 44, changePct: 4.76 },
    { member: member3, title: '肌肉增长异常', description: '肌肉质量增长过快，请确认测量是否准确', level: AlertLevel.DANGER, metric: 'muscleMass', oldValue: 65, newValue: 67, changePct: 3.08 }
  ];

  for (let i = 0; i < alerts.length; i++) {
    const alert = alerts[i];
    await prisma.alert.create({
      data: {
        memberId: alert.member.id,
        userId: i < 2 ? admin.id : undefined,
        title: alert.title,
        description: alert.description,
        level: alert.level,
        status: i < 3 ? AlertStatus.OPEN : AlertStatus.ACKNOWLEDGED,
        metric: alert.metric,
        oldValue: alert.oldValue,
        newValue: alert.newValue,
        changePct: alert.changePct,
        acknowledgedAt: i === 3 ? new Date() : undefined
      }
    });
  }

  console.log('Database seeded successfully!');
  console.log('Admin user: admin@fitness.com');
  console.log('Staff user: staff@fitness.com');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
