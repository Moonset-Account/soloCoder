export const useAuth = () => {
  const user = useState('user', () => ({
    id: 1,
    username: 'admin',
    role: 'admin',
    fullName: '系统管理员',
  }))

  const isAdmin = computed(() => user.value.role === 'admin')
  const isReviewer = computed(() => user.value.role === 'reviewer' || user.value.role === 'admin')
  const isOperator = computed(() => user.value.role === 'operator' || isReviewer.value)

  const setUser = (newUser: any) => {
    user.value = newUser
  }

  const switchRole = async (role: 'admin' | 'operator' | 'reviewer') => {
    const users: Record<string, any> = {
      admin: { id: 1, username: 'admin', role: 'admin', fullName: '系统管理员' },
      operator: { id: 2, username: 'operator', role: 'operator', fullName: '处理人员小王' },
      reviewer: { id: 3, username: 'reviewer', role: 'reviewer', fullName: '审核人员小李' },
    }
    setUser(users[role])
  }

  return {
    user,
    isAdmin,
    isReviewer,
    isOperator,
    switchRole,
  }
}
