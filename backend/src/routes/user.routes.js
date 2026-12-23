import { authenticate, requireRole } from '../auth.js'
import { updateUserRole } from '../controllers/user.controller.js'

export default async function userRoutes(app) {
  app.patch('/api/users/:id/role', {
    preHandler: [authenticate, requireRole('Admin')],
  }, updateUserRole)
}
