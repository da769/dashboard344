import { listProjects, updateProject } from '../controllers/project.controller.js'

export default async function projectRoutes(app) {
  app.get('/api/projects', listProjects)
  app.patch('/api/projects/:id', updateProject)
}
