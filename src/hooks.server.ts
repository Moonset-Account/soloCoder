import type { Handle } from '@sveltejs/kit';
import prisma from '$lib/prisma';

export const handle: Handle = async ({ event, resolve }) => {
  const sessionId = event.cookies.get('session');
  
  if (sessionId) {
    const user = await prisma.user.findFirst({
      where: {
        id: sessionId,
        isActive: true
      }
    });
    
    if (user) {
      event.locals.user = {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role as 'ADMIN' | 'REVIEWER' | 'PROCESSOR'
      };
    }
  }

  return resolve(event);
};
