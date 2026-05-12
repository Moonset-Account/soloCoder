import { json } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export async function GET() {
	const logs = await prisma.auditLog.findMany({
		include: {
			performedBy: true
		},
		orderBy: { createdAt: 'desc' },
		take: 100
	});
	return json(logs);
}
