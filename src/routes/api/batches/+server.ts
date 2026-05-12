import { json } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export async function GET() {
	const batches = await prisma.importBatch.findMany({
		orderBy: { importedAt: 'desc' }
	});
	return json(batches);
}
