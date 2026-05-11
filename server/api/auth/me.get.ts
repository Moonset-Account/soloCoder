import { getAuthUser } from '~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const user = getAuthUser(event)
  
  if (!user) {
    throw createError({
      statusCode: 401,
      message: '未登录或会话已过期'
    })
  }
  
  return {
    success: true,
    data: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role
    }
  }
})
