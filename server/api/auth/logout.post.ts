import { logoutSession, getAuthUser } from '~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const user = getAuthUser(event)
  
  if (user) {
    const authHeader = getHeader(event, 'authorization')
    if (authHeader) {
      const token = authHeader.substring(7)
      logoutSession(token)
    }
  }
  
  return {
    success: true,
    message: '已退出登录'
  }
})
