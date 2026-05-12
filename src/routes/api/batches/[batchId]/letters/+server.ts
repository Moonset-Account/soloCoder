import { json } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export async function GET({ params }: { params: { batchId: string } }) {
	const letters = await prisma.legalLetter.findMany({
		where: { batchId: params.batchId },
		orderBy: { referenceNumber: 'asc' }
	});
	return json(letters);
}
