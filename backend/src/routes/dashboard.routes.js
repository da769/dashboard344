import { authenticate } from '../auth.js'
import { getSummary, listActivity } from '../controllers/dashboard.controller.js'

export default async function dashboardRoutes(app) {
  app.get('/api/dashboard/summary', { preHandler: authenticate }, getSummary)
  app.get('/api/activity', { preHandler: authenticate }, listActivity)
}
