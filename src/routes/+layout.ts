import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ fetch }) => {
  try {
    const res = await fetch('/api/user');
    if (res.ok) {
      const data = await res.json();
      return { user: data.data };
    }
  } catch (e) {
  }
  
  return {
    user: {
      id: 'demo-admin',
      name: '演示管理员',
      role: 'ADMIN'
    }
  };
};
