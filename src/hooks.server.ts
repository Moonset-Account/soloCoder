import type { Handle } from '@sveltejs/kit';
import { getUserFromCookie } from '$lib/auth';

export const handle: Handle = async ({ event, resolve }) => {
  const cookie = event.request.headers.get('cookie');
  event.locals.user = await getUserFromCookie(cookie);

  return resolve(event);
};
