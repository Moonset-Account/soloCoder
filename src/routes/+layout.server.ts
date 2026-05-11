import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ url, locals }) => {
  const publicPaths = ['/login', '/api/login', '/api/logout', '/api/me'];
  const isPublic = publicPaths.some(p => url.pathname.startsWith(p));
  const isApi = url.pathname.startsWith('/api');

  if (!locals.user && !isPublic && !isApi) {
    throw redirect(302, '/login');
  }

  if (locals.user && url.pathname === '/login') {
    throw redirect(302, '/');
  }

  return {
    user: locals.user
  };
};
