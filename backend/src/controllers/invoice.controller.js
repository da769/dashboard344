import { prisma } from '../config/db.js'

export async function listInvoices() {
  return { data: await prisma.invoice.findMany({ include: { customer: true } }) }
}
