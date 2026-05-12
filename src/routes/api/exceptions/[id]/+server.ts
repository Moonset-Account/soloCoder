import { json } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export async function PUT({ params, request }: { params: { id: string }; request: Request }) {
	const data = await request.json();

	const updateData: any = {
		status: data.status,
		attributedTo: data.attributedTo
	};

	if (data.status === 'RESOLVED') {
		updateData.resolution = data.resolution;
		updateData.resolvedAt = new Date();
	}

	const updated = await prisma.exception.update({
		where: { id: params.id },
		data: updateData,
		include: {
			letter: true
		}
	});

	return json(updated);
}
