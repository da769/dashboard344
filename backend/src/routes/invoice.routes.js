import { listInvoices } from '../controllers/invoice.controller.js'

export default async function invoiceRoutes(app) {
  app.get('/api/invoices', listInvoices)
}
