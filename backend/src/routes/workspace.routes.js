import { authenticate, requireRole } from '../auth.js'
import { createWorkspace, listWorkspaces } from '../controllers/workspace.controller.js'

export default async function workspaceRoutes(app) {
  app.get('/api/workspaces', { preHandler: [authenticate, requireRole('Admin')] }, listWorkspaces)
  app.post('/api/workspaces', { preHandler: [authenticate, requireRole('Admin')] }, createWorkspace)
}
