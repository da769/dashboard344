import { randomUUID } from 'node:crypto'

const now = () => new Date().toISOString()

const customers = [
  { id: 'cus_acme', name: 'Acme Corporation', email: 'hello@acme.example', status: 'active', createdAt: '2026-11-02T09:00:00.000Z' },
  { id: 'cus_bright', name: 'Bright Labs', email: 'team@bright.example', status: 'active', createdAt: '2026-10-18T09:00:00.000Z' },
  { id: 'cus_verde', name: 'Verde & Co.', email: 'contact@verde.example', status: 'active', createdAt: '2026-09-24T09:00:00.000Z' },
]

const projects = [
  { id: 'prj_redesign', name: 'Website redesign', customerId: 'cus_acme', status: 'in_progress', progress: 78, dueDate: '2026-12-22' },
  { id: 'prj_mobile', name: 'Mobile app development', customerId: 'cus_bright', status: 'in_progress', progress: 54, dueDate: '2026-12-30' },
  { id: 'prj_brand', name: 'Brand identity package', customerId: 'cus_verde', status: 'in_progress', progress: 32, dueDate: '2027-01-06' },
]

const invoices = [
  { id: 'inv_1048', customerId: 'cus_acme', amount: 12400, status: 'paid', issuedAt: '2026-12-08' },
  { id: 'inv_1049', customerId: 'cus_bright', amount: 8240, status: 'pending', issuedAt: '2026-12-12' },
  { id: 'inv_1050', customerId: 'cus_verde', amount: 5900, status: 'pending', issuedAt: '2026-12-15' },
]

const activity = [
  { id: 'act_1', type: 'invoice_paid', message: 'Acme Corporation paid invoice #1048', createdAt: '2026-12-18T08:48:00.000Z' },
  { id: 'act_2', type: 'customer_added', message: 'Maria Santos joined your workspace', createdAt: '2026-12-18T06:58:00.000Z' },
]

const createId = (prefix) => `${prefix}_${randomUUID().slice(0, 8)}`

export const store = {
  listCustomers() { return customers },
  findCustomer(id) { return customers.find((customer) => customer.id === id) },
  createCustomer(input) {
    const customer = { id: createId('cus'), ...input, createdAt: now() }
    customers.unshift(customer)
    return customer
  },
  listProjects() { return projects.map((project) => ({ ...project, customer: this.findCustomer(project.customerId) })) },
  findProject(id) { return projects.find((project) => project.id === id) },
  updateProject(id, input) {
    const project = this.findProject(id)
    if (!project) return undefined
    Object.assign(project, input)
    return project
  },
  listInvoices() { return invoices.map((invoice) => ({ ...invoice, customer: this.findCustomer(invoice.customerId) })) },
  getSummary() {
    return {
      totalRevenue: 128430,
      activeCustomers: customers.filter((customer) => customer.status === 'active').length,
      openProjects: projects.filter((project) => project.status !== 'completed').length,
      pendingInvoices: invoices.filter((invoice) => invoice.status === 'pending').reduce((sum, invoice) => sum + invoice.amount, 0),
      revenue: [32, 41, 36, 52, 47, 64, 58, 74, 69, 82, 78, 91].map((value, index) => ({ month: index + 1, revenue: value * 1000 })),
    }
  },
  listActivity() { return activity },
}
