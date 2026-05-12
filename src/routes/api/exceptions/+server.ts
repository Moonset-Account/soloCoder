import { json } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export async function GET() {
	const exceptions = await prisma.exception.findMany({
		include: {
			letter: true
		},
		orderBy: { createdAt: 'desc' }
	});
	return json(exceptions);
}
