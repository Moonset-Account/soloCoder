interface Toast {
  id: number
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
}

export function useNotification() {
  const toasts = useState<Toast[]>('toasts', () => [])
  const nextId = ref(1)

  function addToast(type: Toast['type'], message: string) {
    const id = nextId.value++
    toasts.value.push({ id, type, message })
    
    setTimeout(() => {
      removeToast(id)
    }, 4000)
  }

  function removeToast(id: number) {
    const index = toasts.value.findIndex(t => t.id === id)
    if (index > -1) {
      toasts.value.splice(index, 1)
    }
  }

  function success(message: string) {
    addToast('success', message)
  }

  function error(message: string) {
    addToast('error', message)
  }

  function warning(message: string) {
    addToast('warning', message)
  }

  function info(message: string) {
    addToast('info', message)
  }

  return {
    toasts,
    addToast,
    removeToast,
    success,
    error,
    warning,
    info
  }
}
