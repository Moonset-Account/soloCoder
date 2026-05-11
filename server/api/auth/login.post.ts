import { authenticateUser, logoutSession, getAuthUser } from '~/server/utils/auth'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { username, password } = body
  
  if (!username || !password) {
    throw createError({
      statusCode: 400,
      message: '用户名和密码不能为空'
    })
  }
  
  const result = authenticateUser(username, password)
  
  if (!result) {
    throw createError({
      statusCode: 401,
      message: '用户名或密码错误'
    })
  }
  
  return {
    success: true,
    data: {
      token: result.token,
      user: {
      id: result.user.id,
      username: result.user.username,
      name: result.user.name,
      role: result.user.role
    }
    }
  }
})
