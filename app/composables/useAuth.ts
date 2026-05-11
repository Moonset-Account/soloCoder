import type { User, UserRole } from '~/types'

export function useAuth() {
  const currentUser = useState<User | null>('currentUser', () => null)

  const isAdmin = computed(() => currentUser.value?.role === 'admin')
  const isExecutor = computed(() => currentUser.value?.role === 'executor')
  const isLoggedIn = computed(() => !!currentUser.value)

  function restoreUserFromStorage() {
    if (import.meta.client) {
      const stored = localStorage.getItem('currentUser')
      if (stored) {
        try {
          currentUser.value = JSON.parse(stored)
        } catch {
          currentUser.value = null
        }
      }
    }
  }

  if (import.meta.client && !currentUser.value) {
    restoreUserFromStorage()
  }

  function login(username: string, password: string): Promise<boolean> {
    return new Promise((resolve) => {
      setTimeout(() => {
        let user: User | null = null
        
        if (username === 'admin' && password === 'admin123') {
          user = {
            id: 1,
            username: 'admin',
            name: '系统管理员',
            role: 'admin',
            created_at: '2026-01-01'
          }
        } else if (username === 'executor' && password === 'user123') {
          user = {
            id: 2,
            username: 'executor',
            name: '张三',
            role: 'executor',
            created_at: '2026-01-01'
          }
        } else if (username === 'executor2' && password === 'user123') {
          user = {
            id: 3,
            username: 'executor2',
            name: '李四',
            role: 'executor',
            created_at: '2026-01-01'
          }
        }

        if (user) {
          currentUser.value = user
          if (import.meta.client) {
            localStorage.setItem('currentUser', JSON.stringify(user))
          }
          resolve(true)
        } else {
          resolve(false)
        }
      }, 300)
    })
  }

  function logout() {
    currentUser.value = null
    if (import.meta.client) {
      localStorage.removeItem('currentUser')
    }
    navigateTo('/login')
  }

  function hasPermission(requiredRole: UserRole): boolean {
    if (!currentUser.value) return false
    if (currentUser.value.role === 'admin') return true
    return currentUser.value.role === requiredRole
  }

  return {
    currentUser,
    isAdmin,
    isExecutor,
    isLoggedIn,
    login,
    logout,
    hasPermission,
    restoreUserFromStorage
  }
}
