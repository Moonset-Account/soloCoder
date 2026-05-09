import { db } from "./client";
import {
  users,
  books,
  platforms,
  priceComparisons,
  priceHistory,
  activityLogs,
} from "./schema";
import { eq } from "drizzle-orm";

const seed = async () => {
  console.log("🌱 开始初始化数据库...");

  const existingUsers = await db.select().from(users);
  if (existingUsers.length > 0) {
    console.log("✅ 数据库已初始化，跳过 seed");
    return;
  }

  console.log("📝 创建示例用户...");
  await db.insert(users).values([
    {
      id: "user-1",
      name: "管理员",
      email: "admin@example.com",
      role: "admin",
    },
    {
      id: "user-2",
      name: "张三",
      email: "zhangsan@example.com",
      role: "user",
    },
    {
      id: "user-3",
      name: "李四",
      email: "lisi@example.com",
      role: "user",
    },
  ]);

  console.log("📝 创建示例平台...");
  await db.insert(platforms).values([
    {
      id: "platform-1",
      name: "孔夫子旧书网",
      code: "kongfz",
      baseUrl: "https://www.kongfz.com",
      feePercentage: 5,
    },
    {
      id: "platform-2",
      name: "转转二手",
      code: "zhuanzhuan",
      baseUrl: "https://www.zhuanzhuan.com",
      feePercentage: 3,
    },
    {
      id: "platform-3",
      name: "闲鱼",
      code: "xianyu",
      baseUrl: "https://2.taobao.com",
      feePercentage: 0,
    },
    {
      id: "platform-4",
      name: "多抓鱼",
      code: "duozhuayu",
      baseUrl: "https://www.duozhuayu.com",
      feePercentage: 8,
    },
  ]);

  console.log("📝 创建示例图书...");
  const sampleBooks = [
    {
      id: "book-1",
      isbn: "9787111213826",
      title: "深入理解计算机系统",
      author: "Randal E. Bryant",
      publisher: "机械工业出版社",
      publishDate: "2016-11",
      condition: "like_new",
      purchasePrice: 35,
      targetProfitMargin: 0.4,
      status: "price_updated",
      notes: "品相极佳，无划线",
      createdBy: "user-2",
    },
    {
      id: "book-2",
      isbn: "9787115428028",
      title: "JavaScript高级程序设计",
      author: "Nicholas C. Zakas",
      publisher: "人民邮电出版社",
      publishDate: "2017-09",
      condition: "good",
      purchasePrice: 28,
      targetProfitMargin: 0.35,
      status: "comparing",
      notes: "第3版，少量笔记",
      createdBy: "user-2",
    },
    {
      id: "book-3",
      isbn: "9787201097688",
      title: "活着",
      author: "余华",
      publisher: "作家出版社",
      publishDate: "2012-08",
      condition: "good",
      purchasePrice: 12,
      targetProfitMargin: 0.5,
      status: "pending",
      notes: "经典文学作品",
      createdBy: "user-3",
    },
    {
      id: "book-4",
      isbn: "9787544258900",
      title: "百年孤独",
      author: "加西亚·马尔克斯",
      publisher: "南海出版公司",
      publishDate: "2011-06",
      condition: "fair",
      purchasePrice: 15,
      targetProfitMargin: 0.45,
      status: "sold",
      notes: "已在闲鱼售出",
      createdBy: "user-3",
    },
    {
      id: "book-5",
      isbn: "9787508647357",
      title: "人类简史",
      author: "尤瓦尔·赫拉利",
      publisher: "中信出版社",
      publishDate: "2014-11",
      condition: "like_new",
      purchasePrice: 25,
      targetProfitMargin: 0.4,
      status: "error",
      notes: "比价时发现异常，需要人工处理",
      createdBy: "user-2",
    },
    {
      id: "book-6",
      isbn: "9787111613778",
      title: "算法导论",
      author: "Thomas H. Cormen",
      publisher: "机械工业出版社",
      publishDate: "2013-01",
      condition: "good",
      purchasePrice: 45,
      targetProfitMargin: 0.35,
      status: "pending",
      notes: "第3版，少量笔迹",
      createdBy: "user-3",
    },
  ];

  for (const book of sampleBooks) {
    await db.insert(books).values(book);
  }

  console.log("📝 创建示例比价记录...");
  const sampleComparisons = [
    {
      id: "comp-1",
      bookId: "book-1",
      platformId: "platform-1",
      competitorPrice: 68,
      competitorShipping: 5,
      competitorTotal: 73,
      ourPrice: 65,
      ourShipping: 5,
      ourTotal: 70,
      priceDifference: -3,
      position: 2,
      status: "lower",
    },
    {
      id: "comp-2",
      bookId: "book-1",
      platformId: "platform-3",
      competitorPrice: 75,
      competitorShipping: 0,
      competitorTotal: 75,
      ourPrice: 72,
      ourShipping: 0,
      ourTotal: 72,
      priceDifference: -3,
      position: 1,
      status: "lower",
    },
    {
      id: "comp-3",
      bookId: "book-2",
      platformId: "platform-1",
      competitorPrice: 55,
      competitorShipping: 5,
      competitorTotal: 60,
      ourPrice: 52,
      ourShipping: 5,
      ourTotal: 57,
      priceDifference: -3,
      position: 3,
      status: "lower",
    },
    {
      id: "comp-4",
      bookId: "book-2",
      platformId: "platform-2",
      competitorPrice: 50,
      competitorShipping: 6,
      competitorTotal: 56,
      ourPrice: 55,
      ourShipping: 5,
      ourTotal: 60,
      priceDifference: 4,
      position: 5,
      status: "higher",
    },
    {
      id: "comp-5",
      bookId: "book-5",
      platformId: "platform-1",
      competitorPrice: null,
      status: "error",
    },
  ];

  for (const comp of sampleComparisons) {
    await db.insert(priceComparisons).values(comp);
  }

  console.log("📝 创建示例价格历史...");
  const samplePriceHistory = [
    {
      id: "history-1",
      bookId: "book-1",
      platformId: "platform-1",
      oldPrice: 70,
      newPrice: 65,
      reason: "竞品降价，需要跟进",
      changedBy: "user-2",
    },
    {
      id: "history-2",
      bookId: "book-1",
      platformId: "platform-3",
      oldPrice: 78,
      newPrice: 72,
      reason: "价格优化",
      changedBy: "user-2",
    },
    {
      id: "history-3",
      bookId: "book-4",
      platformId: "platform-3",
      oldPrice: 35,
      newPrice: 32,
      reason: "促销活动",
      changedBy: "user-3",
    },
  ];

  for (const history of samplePriceHistory) {
    await db.insert(priceHistory).values(history);
  }

  console.log("📝 创建示例活动日志...");
  const sampleLogs = [
    {
      id: "log-1",
      userId: "user-2",
      action: "create",
      entityType: "book",
      entityId: "book-1",
      details: JSON.stringify({ title: "深入理解计算机系统" }),
    },
    {
      id: "log-2",
      userId: "user-2",
      action: "update_price",
      entityType: "book",
      entityId: "book-1",
      details: JSON.stringify({
        oldPrice: 70,
        newPrice: 65,
        platform: "孔夫子旧书网",
      }),
    },
    {
      id: "log-3",
      userId: "user-3",
      action: "create",
      entityType: "book",
      entityId: "book-4",
      details: JSON.stringify({ title: "百年孤独" }),
    },
    {
      id: "log-4",
      userId: "user-3",
      action: "sold",
      entityType: "book",
      entityId: "book-4",
      details: JSON.stringify({ title: "百年孤独", platform: "闲鱼" }),
    },
    {
      id: "log-5",
      userId: "user-1",
      action: "batch_compare",
      entityType: "system",
      details: JSON.stringify({ booksCount: 5, platformsCount: 4 }),
    },
  ];

  for (const log of sampleLogs) {
    await db.insert(activityLogs).values(log);
  }

  console.log("✅ 数据库初始化完成！");
  console.log("\n📋 示例账号：");
  console.log("  - 管理员: admin@example.com");
  console.log("  - 普通用户: zhangsan@example.com, lisi@example.com");
};

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ 种子数据初始化失败:", error);
    process.exit(1);
  });
