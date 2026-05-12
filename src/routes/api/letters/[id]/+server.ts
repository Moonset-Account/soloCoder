import { json } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export async function PUT({ params, request }: { params: { id: string }; request: Request }) {
	const data = await request.json();
	
	const updated = await prisma.legalLetter.update({
		where: { id: params.id },
		data: {
			debtorName: data.debtorName,
			debtorIdCard: data.debtorIdCard,
			debtorPhone: data.debtorPhone,
			debtorAddress: data.debtorAddress,
			loanAmount: data.loanAmount,
			overdueDays: data.overdueDays,
			interestAmount: data.interestAmount,
			totalAmount: data.totalAmount,
			loanContractNo: data.loanContractNo,
			lawFirm: data.lawFirm,
			lawyerName: data.lawyerName,
			status: data.status,
			isModified: true,
			modifiedAt: new Date()
		}
	});
	
	return json(updated);
}
