import { authenticate, requireRole } from '../auth.js'
import {
  createCustomer,
  deleteCustomer,
  getCustomer,
  listCustomers,
  updateCustomer,
} from '../controllers/customer.controller.js'

export default async function customerRoutes(app) {
  app.get('/api/customers', { preHandler: authenticate }, listCustomers)
  app.post('/api/customers', { preHandler: [authenticate, requireRole('Admin', 'Manager')] }, createCustomer)
  app.get('/api/customers/:id', { preHandler: authenticate }, getCustomer)
  app.patch('/api/customers/:id', { preHandler: [authenticate, requireRole('Admin', 'Manager')] }, updateCustomer)
  app.delete('/api/customers/:id', { preHandler: [authenticate, requireRole('Admin')] }, deleteCustomer)
}
