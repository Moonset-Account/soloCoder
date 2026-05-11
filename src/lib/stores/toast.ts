import { writable } from 'svelte/store';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

function createToastStore() {
  const { subscribe, update } = writable<Toast[]>([]);
  let id = 0;

  function show(message: string, type: ToastType = 'info', duration = 3000) {
    const toastId = ++id;
    update((toasts) => [...toasts, { id: toastId, message, type }]);

    setTimeout(() => {
      update((toasts) => toasts.filter((t) => t.id !== toastId));
    }, duration);
  }

  function success(message: string) {
    show(message, 'success');
  }

  function error(message: string) {
    show(message, 'error');
  }

  function info(message: string) {
    show(message, 'info');
  }

  function warning(message: string) {
    show(message, 'warning');
  }

  return {
    subscribe,
    show,
    success,
    error,
    info,
    warning
  };
}

export const toastStore = createToastStore();
