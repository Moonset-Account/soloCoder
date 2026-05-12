import { PrismaClient, RabbitStatus, WeightStatus, AlertLevel, AlertStatus, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('开始播种数据...');

  await prisma.user.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.weightRecord.deleteMany();
  await prisma.feedPlan.deleteMany();
  await prisma.rabbit.deleteMany();

  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      name: '管理员',
      role: UserRole.ADMIN
    }
  });

  const operator1 = await prisma.user.create({
    data: {
      username: 'operator1',
      name: '张值班',
      role: UserRole.OPERATOR
    }
  });

  const operator2 = await prisma.user.create({
    data: {
      username: 'operator2',
      name: '李执行',
      role: UserRole.OPERATOR
    }
  });

  const viewer = await prisma.user.create({
    data: {
      username: 'viewer',
      name: '王观察',
      role: UserRole.VIEWER
    }
  });

  console.log('创建用户完成');

  const rabbitBreeds = ['新西兰白兔', '日本大耳白兔', '青紫蓝兔', '比利时兔', '加利福尼亚兔'];
  const groups = ['A组-对照组', 'B组-实验组1', 'C组-实验组2', 'D组-恢复期'];
  const genders = ['公', '母'];

  const rabbits = [];
  for (let i = 1; i <= 20; i++) {
    const birthDate = new Date();
    birthDate.setMonth(birthDate.getMonth() - Math.floor(Math.random() * 12 + 3));
    
    const rabbit = await prisma.rabbit.create({
      data: {
        tagNumber: `RAB-${String(i).padStart(3, '0')}`,
        name: `兔子${i}号`,
        breed: rabbitBreeds[Math.floor(Math.random() * rabbitBreeds.length)],
        birthDate,
        gender: genders[Math.floor(Math.random() * genders.length)],
        group: groups[Math.floor(Math.random() * groups.length)],
        expectedMinWeight: 2500 + Math.floor(Math.random() * 500),
        expectedMaxWeight: 3500 + Math.floor(Math.random() * 500),
        status: Math.random() > 0.1 ? RabbitStatus.ACTIVE : RabbitStatus.INACTIVE
      }
    });
    rabbits.push(rabbit);
  }

  console.log('创建兔子数据完成，共', rabbits.length, '只');

  const operators = [operator1, operator2];
  for (const rabbit of rabbits) {
    for (let day = 30; day >= 0; day--) {
      const recordedAt = new Date();
      recordedAt.setDate(recordedAt.getDate() - day);
      recordedAt.setHours(8 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 60), 0, 0);

      const baseWeight = (rabbit.expectedMinWeight + rabbit.expectedMaxWeight) / 2;
      const variation = (Math.random() - 0.5) * 400;
      const weight = Math.round(baseWeight + variation);
      
      let status = WeightStatus.NORMAL;
      let anomalies: string | null = null;

      if (weight < rabbit.expectedMinWeight) {
        status = weight < rabbit.expectedMinWeight - 200 ? WeightStatus.ABNORMAL : WeightStatus.WARNING;
        anomalies = '体重低于预期范围';
      } else if (weight > rabbit.expectedMaxWeight) {
        status = weight > rabbit.expectedMaxWeight + 200 ? WeightStatus.ABNORMAL : WeightStatus.WARNING;
        anomalies = '体重高于预期范围';
      }

      if (day === 15 && Math.random() > 0.7) {
        status = WeightStatus.ABNORMAL;
        anomalies = anomalies ? anomalies + '; 突然波动' : '体重突然波动';
      }

      const weightRecord = await prisma.weightRecord.create({
        data: {
          rabbitId: rabbit.id,
          weight,
          unit: 'g',
          convertedWeight: Math.round(weight / 10),
          convertedUnit: 'kg',
          recordedAt,
          recordedBy: operators[Math.floor(Math.random() * operators.length)].name,
          status,
          isLocked: day < 20,
          lockedAt: day < 20 ? recordedAt : null,
          lockedBy: day < 20 ? admin.name : null,
          anomalies,
          notes: day % 7 === 0 ? '周检记录' : null
        }
      });

      if (status !== WeightStatus.NORMAL) {
        await prisma.alert.create({
          data: {
            rabbitId: rabbit.id,
            type: 'WEIGHT_ANOMALY',
            level: status === WeightStatus.ABNORMAL ? AlertLevel.CRITICAL : AlertLevel.WARNING,
            message: `${rabbit.tagNumber} ${rabbit.name || ''} 体重异常: ${weight}g (预期: ${rabbit.expectedMinWeight}-${rabbit.expectedMaxWeight}g)`,
            status: Math.random() > 0.6 ? AlertStatus.PENDING : (Math.random() > 0.5 ? AlertStatus.ACKNOWLEDGED : AlertStatus.RESOLVED),
            acknowledgedAt: Math.random() > 0.6 ? null : new Date(recordedAt.getTime() + 3600000),
            acknowledgedBy: Math.random() > 0.6 ? null : admin.name,
            resolvedAt: Math.random() > 0.8 ? null : new Date(recordedAt.getTime() + 7200000),
            resolvedBy: Math.random() > 0.8 ? null : admin.name,
            resolutionNotes: Math.random() > 0.8 ? null : '已核实，属正常波动范围',
            weightRecordId: weightRecord.id
          }
        });
      }
    }

    await prisma.feedPlan.create({
      data: {
        rabbitId: rabbit.id,
        formula: '基础饲料配方-A',
        dailyAmount: 150 + Math.floor(Math.random() * 50),
        unit: 'g',
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        isActive: true,
        createdBy: admin.name,
        notes: '标准饲喂方案'
      }
    });
  }

  console.log('称重记录、告警、饲料配比数据创建完成');
  console.log('数据播种完成!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
