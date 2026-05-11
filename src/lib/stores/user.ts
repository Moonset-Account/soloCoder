import { writable } from 'svelte/store';
import type { User } from '@prisma/client';

function createUserStore() {
  const { subscribe, set, update } = writable<User | null>(null);

  async function fetchUser() {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        set(data.user);
      } else {
        set(null);
      }
    } catch {
      set(null);
    }
  }

  async function login(email: string): Promise<{ user: User } | { error: string }> {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });

    const data = await response.json();

    if (response.ok) {
      set(data.user);
      return { user: data.user };
    }

    return { error: data.error || '登录失败' };
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    set(null);
  }

  return {
    subscribe,
    set,
    update,
    fetchUser,
    login,
    logout
  };
}

export const userStore = createUserStore();
