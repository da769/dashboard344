import { authenticate, requireRole } from '../auth.js'
import {
  createInvoice,
  deleteInvoice,
  getInvoice,
  listInvoices,
  updateInvoice,
} from '../controllers/invoice.controller.js'

export default async function invoiceRoutes(app) {
  app.get('/api/invoices', { preHandler: authenticate }, listInvoices)
  app.post('/api/invoices', { preHandler: [authenticate, requireRole('Admin', 'Manager')] }, createInvoice)
  app.get('/api/invoices/:id', { preHandler: authenticate }, getInvoice)
  app.patch('/api/invoices/:id', { preHandler: [authenticate, requireRole('Admin', 'Manager')] }, updateInvoice)
  app.delete('/api/invoices/:id', { preHandler: [authenticate, requireRole('Admin')] }, deleteInvoice)
}
