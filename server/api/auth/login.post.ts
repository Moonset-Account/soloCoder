import { db } from '../../utils/database'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { username, password } = body

    if (!username || !password) {
      return { success: false, message: '用户名和密码不能为空' }
    }

    const user = db.prepare('SELECT id, username, role, name FROM users WHERE username = ? AND password = ?').get(username, password) as any

    if (!user) {
      return { success: false, message: '用户名或密码错误' }
    }

    return { 
      success: true, 
      data: {
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          name: user.name
        },
        token: `mock_token_${user.id}_${Date.now()}`
      }
    }
  } catch (error) {
    return { success: false, message: '登录失败' }
  }
})
