import type { HttpContext } from '@adonisjs/core/http'
import { AuditService } from '#services/audit_service'

export default class AuthController {
  async showLogin({ inertia }: HttpContext) {
    return inertia.render('login', {
      demoAccounts: [
        { email: 'admin@example.com', password: 'admin123', role: '管理员' },
        { email: 'reviewer@example.com', password: 'reviewer123', role: '审核人员' },
        { email: 'operator@example.com', password: 'operator123', role: '操作人员' },
      ],
    })
  }

  async login({ request, response, auth, session }: HttpContext) {
    const { email, password } = request.only(['email', 'password'])

    try {
      await auth.use('web').attempt(email, password)
      
      await AuditService.log(
        'read',
        'auth',
        null,
        undefined,
        null,
        { email }
      )
      
      response.status(302)
      response.header('Location', '/license-keys')
      return response.send(null)
    } catch {
      session.flash('error', '邮箱或密码不正确')
      response.status(302)
      response.header('Location', '/login')
      return response.send(null)
    }
  }

  async logout({ auth, response }: HttpContext) {
    await auth.use('web').logout()
    response.status(302)
    response.header('Location', '/login')
    return response.send(null)
  }
}
