import { authenticate, requireRole } from '../auth.js'
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from '../controllers/project.controller.js'

export default async function projectRoutes(app) {
  app.get('/api/projects', { preHandler: authenticate }, listProjects)
  app.post('/api/projects', { preHandler: [authenticate, requireRole('Admin', 'Manager')] }, createProject)
  app.get('/api/projects/:id', { preHandler: authenticate }, getProject)
  app.patch('/api/projects/:id', { preHandler: [authenticate, requireRole('Admin', 'Manager')] }, updateProject)
  app.delete('/api/projects/:id', { preHandler: [authenticate, requireRole('Admin')] }, deleteProject)
}
