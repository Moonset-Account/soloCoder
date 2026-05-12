import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
	console.log('开始种子数据生成...');

	// 创建用户
	const admin = await prisma.user.upsert({
		where: { email: 'admin@lawfirm.com' },
		update: {},
		create: {
			name: '系统管理员',
			email: 'admin@lawfirm.com',
			role: 'ADMIN'
		}
	});

	const processor = await prisma.user.upsert({
		where: { email: 'processor@lawfirm.com' },
		update: {},
		create: {
			name: '处理员张三',
			email: 'processor@lawfirm.com',
			role: 'PROCESSOR'
		}
	});

	const reviewer = await prisma.user.upsert({
		where: { email: 'reviewer@lawfirm.com' },
		update: {},
		create: {
			name: '审核员李四',
			email: 'reviewer@lawfirm.com',
			role: 'REVIEWER'
		}
	});

	console.log('用户创建完成');

	// 创建导入批次
	const batch1 = await prisma.importBatch.create({
		data: {
			batchNumber: 'BATCH-2024-001',
			fileName: '催收函列表_202401.xlsx',
			totalCount: 5,
			validCount: 3,
			errorCount: 2,
			status: 'COMPLETED',
			importedById: processor.id,
			completedAt: new Date()
		}
	});

	console.log('批次创建完成');

	// 创建法务函数据
	const lettersData = [
		{
			referenceNumber: 'LL-2024-0001',
			debtorName: '王小明',
			debtorIdCard: '310101199001011234',
			debtorPhone: '13800138001',
			debtorAddress: '上海市浦东新区某某路123号',
			loanAmount: 50000.00,
			overdueDays: 90,
			interestAmount: 2250.00,
			totalAmount: 52250.00,
			loanContractNo: 'LOAN-2023-001',
			lawFirm: '正义律师事务所',
			lawyerName: '张律师',
			status: 'APPROVED',
			originalData: JSON.stringify({})
		},
		{
			referenceNumber: 'LL-2024-0002',
			debtorName: '李小红',
			debtorIdCard: '310101199202025678',
			debtorPhone: '13800138002',
			debtorAddress: '北京市朝阳区某某路456号',
			loanAmount: 30000.00,
			overdueDays: 45,
			interestAmount: 675.00,
			totalAmount: 30675.00,
			loanContractNo: 'LOAN-2023-002',
			lawFirm: '正义律师事务所',
			lawyerName: '张律师',
			status: 'PENDING',
			originalData: JSON.stringify({})
		},
		{
			referenceNumber: 'LL-2024-0003',
			debtorName: '张小强',
			debtorIdCard: '310101198803039012',
			debtorPhone: '13800138003',
			debtorAddress: '广州市天河区某某路789号',
			loanAmount: 80000.00,
			overdueDays: 120,
			interestAmount: 4800.00,
			totalAmount: 84800.00,
			loanContractNo: 'LOAN-2023-003',
			lawFirm: '正义律师事务所',
			lawyerName: '李律师',
			status: 'IMPORTED',
			originalData: JSON.stringify({ debtorPhone: '13800138003' })
		},
		{
			referenceNumber: 'LL-2024-0004',
			debtorName: '赵小芳',
			debtorIdCard: '',
			debtorPhone: '13800138004',
			debtorAddress: '深圳市南山区某某路321号',
			loanAmount: 25000.00,
			overdueDays: 60,
			interestAmount: 750.00,
			totalAmount: 25750.00,
			loanContractNo: 'LOAN-2023-004',
			lawFirm: '正义律师事务所',
			lawyerName: '李律师',
			status: 'IMPORTED',
			originalData: JSON.stringify({})
		},
		{
			referenceNumber: 'LL-2024-0005',
			debtorName: '孙大伟',
			debtorIdCard: '310101198505053456',
			debtorPhone: '13800138005',
			debtorAddress: '',
			loanAmount: 15000.00,
			overdueDays: 30,
			interestAmount: 225.00,
			totalAmount: 15225.00,
			loanContractNo: 'LOAN-2023-005',
			lawFirm: '正义律师事务所',
			lawyerName: '王律师',
			status: 'IMPORTED',
			originalData: JSON.stringify({})
		}
	];

	const letters = [];
	for (const letterData of lettersData) {
		const letter = await prisma.legalLetter.create({
			data: {
				...letterData,
				batchId: batch1.id
			}
		});
		letters.push(letter);
	}

	console.log('法务函数据创建完成');

	// 创建异常数据
	await prisma.exception.createMany({
		data: [
			{
				type: 'MISSING_DATA',
				fieldName: 'debtorIdCard',
				description: '债务人身份证号为空',
				status: 'OPEN',
				attributedTo: '数据导入错误',
				batchId: batch1.id,
				letterId: letters[3].id,
				reportedById: processor.id
			},
			{
				type: 'MISSING_DATA',
				fieldName: 'debtorAddress',
				description: '债务人地址为空',
				status: 'IN_PROGRESS',
				attributedTo: '数据导入错误',
				batchId: batch1.id,
				letterId: letters[4].id,
				reportedById: processor.id
			},
			{
				type: 'INVALID_FORMAT',
				fieldName: 'debtorPhone',
				description: '电话号码格式不正确',
				status: 'RESOLVED',
				attributedTo: '数据源问题',
				resolution: '已手动修正电话号码',
				resolvedAt: new Date(),
				resolvedById: processor.id,
				batchId: batch1.id,
				letterId: letters[2].id,
				reportedById: processor.id
			}
		]
	});

	console.log('异常数据创建完成');

	// 创建审计日志
	await prisma.auditLog.createMany({
		data: [
			{
				action: 'IMPORT_BATCH',
				entityType: 'ImportBatch',
				entityId: batch1.id,
				newValues: JSON.stringify({ batchNumber: 'BATCH-2024-001', fileName: '催收函列表_202401.xlsx' }),
				performedById: processor.id,
				batchId: batch1.id,
				ipAddress: '192.168.1.1'
			},
			{
				action: 'UPDATE_STATUS',
				entityType: 'LegalLetter',
				entityId: letters[0].id,
				oldValues: JSON.stringify({ status: 'IMPORTED' }),
				newValues: JSON.stringify({ status: 'APPROVED' }),
				performedById: reviewer.id,
				batchId: batch1.id,
				ipAddress: '192.168.1.2'
			},
			{
				action: 'UPDATE_STATUS',
				entityType: 'LegalLetter',
				entityId: letters[1].id,
				oldValues: JSON.stringify({ status: 'IMPORTED' }),
				newValues: JSON.stringify({ status: 'PENDING' }),
				performedById: reviewer.id,
				batchId: batch1.id,
				ipAddress: '192.168.1.2'
			},
			{
				action: 'RESOLVE_EXCEPTION',
				entityType: 'Exception',
				entityId: 'temp-id',
				newValues: JSON.stringify({ status: 'RESOLVED', resolution: '已手动修正电话号码' }),
				performedById: processor.id,
				batchId: batch1.id,
				ipAddress: '192.168.1.1'
			}
		]
	});

	console.log('审计日志创建完成');
	console.log('所有种子数据生成完成!');
}

main()
	.catch((e) => {
		console.error(e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
