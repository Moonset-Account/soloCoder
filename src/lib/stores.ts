import { writable, derived } from 'svelte/store';
import type { SessionUser } from '$lib/types';

interface Toast {
  id: number;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

export const currentUser = writable<SessionUser | null>(null);
export const toasts = writable<Toast[]>([]);
export const loading = writable<boolean>(false);

let toastId = 0;

export function showToast(type: Toast['type'], message: string, duration: number = 3000) {
  const id = ++toastId;
  const toast: Toast = { id, type, message };
  
  toasts.update($toasts => [...$toasts, toast]);
  
  if (duration > 0) {
    setTimeout(() => {
      toasts.update($toasts => $toasts.filter(t => t.id !== id));
    }, duration);
  }
}

export function removeToast(id: number) {
  toasts.update($toasts => $toasts.filter(t => t.id !== id));
}

export const isAdmin = derived(currentUser, $user => $user?.role === 'ADMIN');
export const isReviewer = derived(currentUser, $user => $user?.role === 'REVIEWER' || $user?.role === 'ADMIN');
export const isProcessor = derived(currentUser, $user => $user?.role === 'PROCESSOR' || $user?.role === 'REVIEWER' || $user?.role === 'ADMIN');

export async function fetchCurrentUser(): Promise<SessionUser | null> {
  try {
    const res = await fetch('/api/me');
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        currentUser.set(data.data);
        return data.data;
      }
    }
  } catch (error) {
    console.error('Fetch user error:', error);
  }
  return null;
}

export async function login(username: string, password: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    const data = await res.json();
    
    if (data.success) {
      currentUser.set(data.data);
      return { success: true };
    }
    
    return { success: false, error: data.error || '登录失败' };
  } catch (error) {
    return { success: false, error: '网络错误，请稍后重试' };
  }
}

export async function logout(): Promise<void> {
  try {
    await fetch('/api/logout', { method: 'POST' });
  } catch (error) {
    console.error('Logout error:', error);
  }
  currentUser.set(null);
}
