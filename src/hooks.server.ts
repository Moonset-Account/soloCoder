import type { Handle } from '@sveltejs/kit';
import { getUserById } from '$lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
  const sessionId = event.cookies.get('session');
  
  if (sessionId) {
    try {
      const user = await getUserById(sessionId);
      if (user) {
        event.locals.user = user;
      }
    } catch (e) {
      event.cookies.delete('session', { path: '/' });
    }
  }

  const response = await resolve(event);
  return response;
};
