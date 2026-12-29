import { authenticate } from '../auth.js'
import { getProfile, login, logout } from '../controllers/auth.controller.js'

export default async function authRoutes(app) {
  app.post('/api/auth/login', login)
  app.get('/api/auth/me', { preHandler: authenticate }, getProfile)
  app.post('/api/auth/logout', { preHandler: authenticate }, logout)
}
