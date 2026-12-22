import { getSummary, listActivity } from '../controllers/dashboard.controller.js'

export default async function dashboardRoutes(app) {
  app.get('/api/dashboard/summary', getSummary)
  app.get('/api/activity', listActivity)
}
