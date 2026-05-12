import type { Handle } from '@sveltejs/kit';
import prisma from '$lib/prisma';
import { UserRole } from '@prisma/client';

export const handle: Handle = async ({ event, resolve }) => {
  const username = event.cookies.get('username');
  
  if (username) {
    const user = await prisma.user.findUnique({
      where: { username }
    });
    
    if (user) {
      event.locals.user = {
        id: user.id,
        name: user.name,
        role: user.role
      };
    }
  } else {
    event.locals.user = {
      id: 'demo-admin',
      name: '演示管理员',
      role: UserRole.ADMIN
    };
  }

  const response = await resolve(event);
  return response;
};
