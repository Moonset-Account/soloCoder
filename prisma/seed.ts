import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type AlertLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED" | "ESCALATED";
type DisposalStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
type Platform = "WEIBO" | "WECHAT" | "DOUYIN" | "XIAOHONGSHU" | "BILIBILI" | "ZHIHU";

async function main() {
  console.log("开始生成种子数据...");

  await prisma.alertUpdate.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.review.deleteMany();
  await prisma.keywordHit.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.keyword.deleteMany();
  await prisma.account.deleteMany();

  const accounts = await prisma.account.createManyAndReturn({
    data: [
      { name: "科技前沿官方", platform: "WEIBO" as Platform },
      { name: "生活小助手", platform: "WECHAT" as Platform },
      { name: "美食探店君", platform: "DOUYIN" as Platform },
      { name: "时尚穿搭日记", platform: "XIAOHONGSHU" as Platform },
      { name: "数码测评站", platform: "BILIBILI" as Platform },
      { name: "职场干货分享", platform: "ZHIHU" as Platform },
    ],
  });

  const keywords = await prisma.keyword.createManyAndReturn({
    data: [
      { word: "垃圾", level: "HIGH" as AlertLevel, category: "辱骂攻击" },
      { word: "骗子", level: "CRITICAL" as AlertLevel, category: "欺诈指控" },
      { word: "假货", level: "CRITICAL" as AlertLevel, category: "商品投诉" },
      { word: "退款", level: "MEDIUM" as AlertLevel, category: "售后服务" },
      { word: "差评", level: "MEDIUM" as AlertLevel, category: "负面评价" },
      { word: "虚假", level: "HIGH" as AlertLevel, category: "内容质疑" },
      { word: "举报", level: "HIGH" as AlertLevel, category: "违规举报" },
      { word: "诈骗", level: "CRITICAL" as AlertLevel, category: "欺诈指控" },
      { word: "失望", level: "LOW" as AlertLevel, category: "情绪表达" },
      { word: "垃圾产品", level: "HIGH" as AlertLevel, category: "商品投诉" },
      { word: "服务差", level: "MEDIUM" as AlertLevel, category: "服务投诉" },
      { word: "骗人", level: "CRITICAL" as AlertLevel, category: "欺诈指控" },
      { word: "质量问题", level: "MEDIUM" as AlertLevel, category: "商品投诉" },
      { word: "抄袭", level: "HIGH" as AlertLevel, category: "版权问题" },
      { word: "恶心", level: "MEDIUM" as AlertLevel, category: "辱骂攻击" },
    ],
  });

  const posts: { id: string; accountId: string; title: string; content: string; publishedAt: Date }[] = [];
  const postTitles = [
    "最新旗舰手机深度评测",
    "夏季养生小妙招分享",
    "城市角落的隐藏美食",
    "本周穿搭灵感合集",
    "程序员必备效率工具推荐",
    "职场新人避坑指南",
    "居家好物推荐清单",
    "旅行攻略：小众景点推荐",
  ];

  for (let i = 0; i < 20; i++) {
    const account = accounts[Math.floor(Math.random() * accounts.length)];
    const post = await prisma.post.create({
      data: {
        title: postTitles[Math.floor(Math.random() * postTitles.length)] + ` #${i + 1}`,
        content: "这是一篇精彩的内容，涵盖了生活的方方面面...",
        accountId: account.id,
        publishedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      },
    });
    posts.push(post);
  }

  const commenters = ["小明同学", "快乐肥宅", "吃瓜群众", "热心网友", "路过的", "匿名用户", "老粉一枚", "新来的"];
  const commentTemplates = [
    { base: "这个{type}真的很垃圾，完全不值这个价格", hasNegative: true, keyword: "垃圾" },
    { base: "骗子！说好的{feature}根本没有", hasNegative: true, keyword: "骗子" },
    { base: "买过一次，是假货，大家别上当", hasNegative: true, keyword: "假货" },
    { base: "体验太差了，想申请退款", hasNegative: true, keyword: "退款" },
    { base: "给个差评，实在是太失望了", hasNegative: true, keyword: "差评" },
    { base: "内容虚假，涉嫌夸大宣传", hasNegative: true, keyword: "虚假" },
    { base: "这种情况应该举报", hasNegative: true, keyword: "举报" },
    { base: "简直是诈骗，骗了我这么多钱", hasNegative: true, keyword: "诈骗" },
    { base: "质量问题很严重，建议大家慎重考虑", hasNegative: true, keyword: "质量问题" },
    { base: "这个产品真的很垃圾，不推荐购买", hasNegative: true, keyword: "垃圾产品" },
    { base: "服务差到极致，再也不会来了", hasNegative: true, keyword: "服务差" },
    { base: "骗人的吧，和描述完全不一样", hasNegative: true, keyword: "骗人" },
    { base: "这篇文章有抄袭嫌疑", hasNegative: true, keyword: "抄袭" },
    { base: "图片看着恶心，体验很差", hasNegative: true, keyword: "恶心" },
    { base: "整体还行，就是发货慢了点", hasNegative: false },
    { base: "挺好用的，推荐给大家", hasNegative: false },
    { base: "已收藏，下次试试", hasNegative: false },
    { base: "支持一下，写得不错", hasNegative: false },
  ];

  for (let i = 0; i < 80; i++) {
    const post = posts[Math.floor(Math.random() * posts.length)];
    const account = accounts.find((a) => a.id === post.accountId)!;
    const template = commentTemplates[Math.floor(Math.random() * commentTemplates.length)];
    const content = template.base
      .replace("{type}", ["产品", "服务", "内容", "体验"][Math.floor(Math.random() * 4)])
      .replace("{feature}", ["功能", "效果", "质量", "服务"][Math.floor(Math.random() * 4)]);

    const comment = await prisma.comment.create({
      data: {
        content,
        postId: post.id,
        accountId: account.id,
        commenter: commenters[Math.floor(Math.random() * commenters.length)],
        commentTime: new Date(Date.now() - Math.random() * 14 * 24 * 60 * 60 * 1000),
      },
    });

    if (template.hasNegative && template.keyword) {
      const keyword = keywords.find((k) => k.word === template.keyword);
      if (keyword) {
        await prisma.keywordHit.create({
          data: {
            keywordId: keyword.id,
            commentId: comment.id,
            hitIndex: content.indexOf(template.keyword),
          },
        });
      }
    }
  }

  const pendingComments = await prisma.comment.findMany({
    include: { keywordHits: { include: { keyword: true } } },
    where: { keywordHits: { some: {} } },
    take: 15,
  });

  for (const comment of pendingComments.slice(0, 5)) {
    const hit = comment.keywordHits[0];
    await prisma.review.create({
      data: {
        commentId: comment.id,
        status: "PENDING" as ReviewStatus,
        reviewer: "",
        shouldAlert: false,
      },
    });
  }

  for (const comment of pendingComments.slice(5, 10)) {
    const hit = comment.keywordHits[0];
    const approved = Math.random() > 0.3;
    const status: ReviewStatus = approved ? "APPROVED" : "REJECTED";
    await prisma.review.create({
      data: {
        commentId: comment.id,
        status,
        reviewer: "张审核",
        notes: approved ? "确认违规，触发告警" : "上下文正常，排除误判",
        shouldAlert: approved,
        alertLevel: approved ? hit?.keyword.level : null,
      },
    });

    if (approved && hit?.keyword) {
      const alert = await prisma.alert.create({
        data: {
          level: hit.keyword.level,
          title: `检测到负面评论：${hit.keyword.word}`,
          description: comment.content.substring(0, 100),
          accountId: comment.accountId,
          postId: comment.postId,
          commentId: comment.id,
          keywordIdsStr: JSON.stringify([hit.keywordId]),
          status: (Math.random() > 0.5 ? "OPEN" : "IN_PROGRESS") as DisposalStatus,
          assignee: Math.random() > 0.5 ? "李运营" : null,
        },
      });

      await prisma.alertUpdate.create({
        data: {
          alertId: alert.id,
          content: "系统自动生成告警",
          operator: "system",
        },
      });
    }
  }

  for (let i = 0; i < 5; i++) {
    const account = accounts[Math.floor(Math.random() * accounts.length)];
    const levels: AlertLevel[] = ["CRITICAL", "CRITICAL", "HIGH", "HIGH", "MEDIUM"];
    const alert = await prisma.alert.create({
      data: {
        level: levels[i],
        title: ["紧急舆情事件", "集中负面反馈", "关键词集中爆发", "投诉量激增", "虚假宣传举报"][i],
        description: "该账号近期出现多条负面评论，需要关注处理...",
        accountId: account.id,
        keywordIdsStr: JSON.stringify([keywords[Math.floor(Math.random() * keywords.length)].id]),
        status: "RESOLVED" as DisposalStatus,
        assignee: ["王主管", "李运营", "张审核"][i % 3],
        resolution: "已联系用户处理，问题解决",
        resolvedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
      },
    });

    await prisma.alertUpdate.createMany({
      data: [
        { alertId: alert.id, content: "运营人员已介入处理", operator: "李运营" },
        { alertId: alert.id, content: "已完成用户沟通", operator: "李运营" },
        { alertId: alert.id, content: "问题解决，关闭告警", operator: "王主管" },
      ],
    });
  }

  console.log("种子数据生成完成！");
  console.log(`- 账号: ${accounts.length} 个`);
  console.log(`- 关键词: ${keywords.length} 个`);
  console.log(`- 帖子: ${posts.length} 篇`);
  console.log(`- 评论: 80 条`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
