interface User {
  id: number
  username: string
  role: 'admin' | 'warehouse' | 'operator'
  name: string
}

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
}

export const useAuth = () => {
  const state = useState<AuthState>('auth', () => ({
    user: null,
    token: null,
    isAuthenticated: false
  }))

  const isAdmin = computed(() => state.value.user?.role === 'admin')
  const isWarehouse = computed(() => state.value.user?.role === 'warehouse')
  const isOperator = computed(() => state.value.user?.role === 'operator')

  const login = async (username: string, password: string) => {
    try {
      const response = await $fetch('/api/auth/login', {
        method: 'POST',
        body: { username, password }
      })

      if (response.success) {
        state.value.user = response.data.user
        state.value.token = response.data.token
        state.value.isAuthenticated = true
        return { success: true }
      } else {
        return { success: false, message: response.message }
      }
    } catch (error) {
      return { success: false, message: '登录请求失败' }
    }
  }

  const logout = () => {
    state.value.user = null
    state.value.token = null
    state.value.isAuthenticated = false
  }

  return {
    state,
    isAdmin,
    isWarehouse,
    isOperator,
    login,
    logout
  }
}
