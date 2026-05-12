import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('开始生成示例数据...');

  const clients = await Promise.all([
    prisma.client.create({
      data: {
        name: '星辰文化传媒',
        contact: '张经理',
        phone: '13800138001',
        email: 'zhang@xingchen.com',
        company: '星辰文化传媒有限公司'
      }
    }),
    prisma.client.create({
      data: {
        name: '优选电商',
        contact: '李总',
        phone: '13900139002',
        email: 'li@youxuan.com',
        company: '优选电商平台'
      }
    }),
    prisma.client.create({
      data: {
        name: '创客工坊',
        contact: '王小姐',
        phone: '13700137003',
        email: 'wang@chuangke.com',
        company: '创客工坊工作室'
      }
    })
  ]);

  console.log('已创建客户数据');

  const projects = await Promise.all([
    prisma.project.create({
      data: {
        name: '618大促产品宣传视频',
        clientId: clients[1].id,
        type: 'product_show',
        status: 'completed',
        videoDuration: 90,
        complexity: 'medium',
        basePrice: 8000,
        deadline: new Date('2026-05-20')
      }
    }),
    prisma.project.create({
      data: {
        name: '品牌形象口播视频',
        clientId: clients[0].id,
        type: 'talk_show',
        status: 'review',
        videoDuration: 60,
        complexity: 'simple',
        basePrice: 3500,
        deadline: new Date('2026-05-25')
      }
    }),
    prisma.project.create({
      data: {
        name: '剧情类种草视频',
        clientId: clients[2].id,
        type: 'drama',
        status: 'in_progress',
        videoDuration: 120,
        complexity: 'high',
        basePrice: 15000,
        deadline: new Date('2026-06-10')
      }
    }),
    prisma.project.create({
      data: {
        name: '产品使用教程视频',
        clientId: clients[1].id,
        type: 'tutorial',
        status: 'completed',
        videoDuration: 180,
        complexity: 'medium',
        basePrice: 6000,
        deadline: new Date('2026-05-10'),
        actualCompleted: new Date('2026-05-08')
      }
    })
  ]);

  console.log('已创建项目数据');

  const invoices = await Promise.all([
    prisma.invoice.create({
      data: {
        invoiceNumber: 'INV202605001',
        projectId: projects[0].id,
        clientId: clients[1].id,
        type: 'charge',
        status: 'paid',
        amount: 8000,
        paidAmount: 8000,
        issueDate: new Date('2026-05-01'),
        dueDate: new Date('2026-05-15'),
        paidDate: new Date('2026-05-10')
      }
    }),
    prisma.invoice.create({
      data: {
        invoiceNumber: 'INV202605002',
        projectId: projects[1].id,
        clientId: clients[0].id,
        type: 'charge',
        status: 'pending',
        amount: 3500,
        issueDate: new Date('2026-05-05'),
        dueDate: new Date('2026-05-20')
      }
    }),
    prisma.invoice.create({
      data: {
        invoiceNumber: 'INV202605003',
        projectId: projects[2].id,
        clientId: clients[2].id,
        type: 'charge',
        status: 'partial',
        amount: 15000,
        paidAmount: 5000,
        discountAmount: 500,
        issueDate: new Date('2026-05-08'),
        dueDate: new Date('2026-06-08')
      }
    }),
    prisma.invoice.create({
      data: {
        invoiceNumber: 'INV202605004',
        projectId: projects[3].id,
        clientId: clients[1].id,
        type: 'charge',
        status: 'paid',
        amount: 6000,
        paidAmount: 5500,
        discountAmount: 500,
        issueDate: new Date('2026-05-02'),
        dueDate: new Date('2026-05-12'),
        paidDate: new Date('2026-05-09')
      }
    })
  ]);

  console.log('已创建账单数据');

  await Promise.all([
    prisma.transaction.create({
      data: {
        invoiceId: invoices[0].id,
        type: 'income',
        amount: 8000,
        paymentMethod: 'transfer',
        transactionDate: new Date('2026-05-10'),
        payer: '优选电商',
        receiver: '工作室'
      }
    }),
    prisma.transaction.create({
      data: {
        invoiceId: invoices[2].id,
        type: 'income',
        amount: 5000,
        paymentMethod: 'wechat',
        transactionDate: new Date('2026-05-10'),
        payer: '创客工坊',
        receiver: '工作室',
        note: '首付款50%'
      }
    }),
    prisma.transaction.create({
      data: {
        invoiceId: invoices[3].id,
        type: 'income',
        amount: 5500,
        paymentMethod: 'alipay',
        transactionDate: new Date('2026-05-09'),
        payer: '优选电商',
        receiver: '工作室'
      }
    })
  ]);

  console.log('已创建交易流水数据');

  await Promise.all([
    prisma.costItem.create({
      data: {
        projectId: projects[0].id,
        category: 'labor',
        name: '剪辑师工时费',
        amount: 2000,
        quantity: 8,
        unit: '小时'
      }
    }),
    prisma.costItem.create({
      data: {
        projectId: projects[0].id,
        category: 'material',
        name: '背景音乐授权',
        amount: 500,
        quantity: 1
      }
    }),
    prisma.costItem.create({
      data: {
        projectId: projects[1].id,
        category: 'labor',
        name: '剪辑师工时费',
        amount: 2000,
        quantity: 4,
        unit: '小时'
      }
    }),
    prisma.costItem.create({
      data: {
        projectId: projects[2].id,
        category: 'labor',
        name: '演员费用',
        amount: 3000,
        quantity: 2,
        unit: '人'
      }
    }),
    prisma.costItem.create({
      data: {
        projectId: projects[2].id,
        category: 'equipment',
        name: '器材租赁',
        amount: 1500,
        quantity: 1
      }
    }),
    prisma.costItem.create({
      data: {
        projectId: projects[3].id,
        category: 'royalty',
        name: '素材版权费',
        amount: 800,
        quantity: 1
      }
    })
  ]);

  console.log('已创建成本明细数据');

  await Promise.all([
    prisma.versionRecord.create({
      data: {
        projectId: projects[0].id,
        versionNumber: 'v1.0',
        title: '初剪版本提交',
        description: '完成基础剪辑和调色',
        status: 'approved',
        createdBy: '剪辑师A'
      }
    }),
    prisma.versionRecord.create({
      data: {
        projectId: projects[0].id,
        versionNumber: 'v1.1',
        title: '修改背景音乐',
        description: '根据客户反馈更换BGM',
        feedback: '背景音乐效果很好，通过',
        status: 'approved',
        createdBy: '剪辑师A'
      }
    }),
    prisma.versionRecord.create({
      data: {
        projectId: projects[1].id,
        versionNumber: 'v1.0',
        title: '口播视频初稿',
        description: '完成口播录制和基础剪辑',
        status: 'feedback_needed',
        feedback: '语速稍快，需要放慢一点，结尾加logo',
        createdBy: '剪辑师B'
      }
    }),
    prisma.versionRecord.create({
      data: {
        projectId: projects[2].id,
        versionNumber: 'v0.5',
        title: '脚本和分镜确认',
        description: '完成剧情脚本和分镜设计',
        status: 'submitted',
        createdBy: '导演C'
      }
    })
  ]);

  console.log('已创建版本记录数据');

  await Promise.all([
    prisma.alert.create({
      data: {
        type: 'payment_overdue',
        severity: 'error',
        title: '账单已逾期',
        description: '账单INV202605002应于5月20日前付款，现已逾期',
        invoiceId: invoices[1].id
      }
    }),
    prisma.alert.create({
      data: {
        type: 'amount_mismatch',
        severity: 'warning',
        title: '实收金额与应收不符',
        description: '账单INV202605004应收6000元，实收5500元，需确认是否有折扣',
        invoiceId: invoices[3].id
      }
    }),
    prisma.alert.create({
      data: {
        type: 'deadline_near',
        severity: 'warning',
        title: '项目即将截止',
        description: '项目「剧情类种草视频」截止日期为6月10日，请注意进度',
        projectId: projects[2].id
      }
    })
  ]);

  console.log('已创建异常提醒数据');
  console.log('所有示例数据生成完成！');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
