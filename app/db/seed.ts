import { db } from "./index";
import { dormitories, currentRecords, alerts, users } from "./schema";

async function seed() {
  console.log("开始生成种子数据...");

  await db.delete(alerts);
  await db.delete(currentRecords);
  await db.delete(dormitories);
  await db.delete(users);

  const dormitoriesData = [];
  const buildings = ["1号楼", "2号楼", "3号楼"];

  for (const building of buildings) {
    for (let floor = 1; floor <= 5; floor++) {
      for (let room = 1; room <= 8; room++) {
        dormitoriesData.push({
          building,
          roomNumber: `${floor}0${room}`,
          floor,
          studentCount: Math.floor(Math.random() * 3) + 3,
          status: Math.random() > 0.8
            ? (["warning", "danger"] as const)[Math.floor(Math.random() * 2)]
            : "normal",
          lastCheckDate: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
        });
      }
    }
  }

  const insertedDormitories = await db
    .insert(dormitories)
    .values(dormitoriesData)
    .returning();

  console.log(`已插入 ${insertedDormitories.length} 个宿舍数据`);

  const currentRecordsData = [];
  const now = Date.now();

  for (let i = 0; i < 500; i++) {
    const dormitory = insertedDormitories[
      Math.floor(Math.random() * insertedDormitories.length)
    ];
    const isAnomaly = Math.random() > 0.85;
    const baseCurrent = 0.5 + Math.random() * 3;

    currentRecordsData.push({
      dormitoryId: dormitory.id,
      timestamp: new Date(now - Math.random() * 7 * 24 * 60 * 60 * 1000),
      currentValue: isAnomaly ? baseCurrent * (1.5 + Math.random() * 2) : baseCurrent,
      voltage: 220 + (Math.random() - 0.5) * 20,
      power: baseCurrent * 220 * (0.8 + Math.random() * 0.4),
      powerFactor: 0.85 + Math.random() * 0.15,
      harmonicDistortion: isAnomaly ? 10 + Math.random() * 20 : 2 + Math.random() * 5,
      isAnomaly,
      anomalyType: isAnomaly
        ? (["overcurrent", "voltage_fluctuation", "harmonic", "unstable"] as const)[
            Math.floor(Math.random() * 4)
          ]
        : null,
      status: isAnomaly
        ? (["pending", "confirmed", "resolved", "false_alarm"] as const)[
            Math.floor(Math.random() * 4)
          ]
        : "pending",
      remark: isAnomaly ? "自动检测到异常电流波形" : null,
      operatorId: 1,
      checkedAt: new Date(now - Math.random() * 24 * 60 * 60 * 1000),
    });
  }

  const insertedRecords = await db
    .insert(currentRecords)
    .values(currentRecordsData)
    .returning();

  console.log(`已插入 ${insertedRecords.length} 条电流记录`);

  const alertsData = [];
  const anomalyRecords = insertedRecords.filter((r) => r.isAnomaly);

  for (const record of anomalyRecords.slice(0, 50)) {
    const severity = ["low", "medium", "high", "critical"] as const;
    const randomSeverity = severity[Math.floor(Math.random() * severity.length)];

    alertsData.push({
      recordId: record.id,
      dormitoryId: record.dormitoryId,
      alertType: record.anomalyType || "overcurrent",
      severity: randomSeverity,
      message: `检测到${
        record.anomalyType === "overcurrent"
          ? "过流"
          : record.anomalyType === "voltage_fluctuation"
          ? "电压波动"
          : record.anomalyType === "harmonic"
          ? "谐波畸变"
          : "电流不稳定"
      }异常，电流值 ${record.currentValue?.toFixed(2)}A`,
      status:
        record.status === "resolved"
          ? "resolved"
          : record.status === "confirmed"
          ? "acknowledged"
          : "active",
      createdAt: record.timestamp,
      acknowledgedAt:
        record.status === "confirmed" ? new Date(now - Math.random() * 60 * 60 * 1000) : null,
      resolvedAt:
        record.status === "resolved" ? new Date(now - Math.random() * 12 * 60 * 60 * 1000) : null,
      acknowledgedBy: record.status === "confirmed" ? 1 : null,
      resolvedBy: record.status === "resolved" ? 1 : null,
      resolutionNote: record.status === "resolved" ? "已现场核查并处理" : null,
    });
  }

  const insertedAlerts = await db.insert(alerts).values(alertsData).returning();

  console.log(`已插入 ${insertedAlerts.length} 条告警记录`);

  await db.insert(users).values([
    {
      username: "admin",
      name: "系统管理员",
      role: "admin",
      passwordHash: "admin123",
    },
    {
      username: "operator1",
      name: "值班员张三",
      role: "operator",
      passwordHash: "operator123",
    },
  ]);

  console.log("种子数据生成完成！");
}

seed().catch(console.error);
