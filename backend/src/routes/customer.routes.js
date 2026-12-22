import { createCustomer, listCustomers } from '../controllers/customer.controller.js'

export default async function customerRoutes(app) {
  app.get('/api/customers', listCustomers)
  app.post('/api/customers', createCustomer)
}
