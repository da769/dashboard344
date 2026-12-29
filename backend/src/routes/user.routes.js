import { authenticate, requireRole } from '../auth.js'
import { createUser, updateUserRole } from '../controllers/user.controller.js'

export default async function userRoutes(app) {
  app.post('/api/users', {
    preHandler: [authenticate, requireRole('Admin')],
  }, createUser)
  app.patch('/api/users/:id/role', {
    preHandler: [authenticate, requireRole('Admin')],
  }, updateUserRole)
}
