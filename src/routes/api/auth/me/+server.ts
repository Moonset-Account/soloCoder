import { json } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request }) => {
  const cookie = request.headers.get('cookie');
  if (!cookie) {
    return json({ user: null });
  }

  const match = cookie.match(/user_id=([^;]+)/);
  if (!match) {
    return json({ user: null });
  }

  const userId = match[1];

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    return json({ user });
  } catch {
    return json({ user: null });
  }
};
