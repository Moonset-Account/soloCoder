import { routeAction$ } from '@builder.io/qwik-city';
import { login } from '~/lib/services/authService';
import { initializeDatabase } from '~/lib/db';

export const useLoginAction = routeAction$((data, { cookie, redirect }) => {
  initializeDatabase();
  
  const result = login(data.username as string, data.password as string);
  
  if (result.success && result.user) {
    cookie.set('userId', result.user.id.toString(), { path: '/', httpOnly: true, maxAge: 60 * 60 * 24 * 7 });
    return {
      success: true,
      user: result.user,
    };
  }
  
  return {
    success: false,
    error: result.error,
  };
}, 'login');

export default function () {
  return null;
}
