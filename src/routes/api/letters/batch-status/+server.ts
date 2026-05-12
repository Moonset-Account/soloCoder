import { json } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export async function PUT({ request }: { request: Request }) {
	const { ids, status } = await request.json();
	
	await prisma.legalLetter.updateMany({
		where: { id: { in: ids } },
		data: { status }
	});
	
	return json({ success: true });
}
