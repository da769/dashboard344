import { prisma } from '../config/db.js'
import { handlePrismaError, paginatedFindMany, parseRequest, withActivity } from '../http.js'
import { idParamsSchema } from '../validators/common.validator.js'
import { createInvoiceSchema, listInvoiceQuerySchema, updateInvoiceSchema } from '../validators/invoice.validator.js'

const invoiceInclude = { customer: true }

function invoiceData(data) {
  const normalized = {
    ...data,
    ...(typeof data.dueDate === 'string' ? { dueDate: new Date(data.dueDate) } : {}),
    ...(typeof data.paidAt === 'string' ? { paidAt: new Date(data.paidAt) } : {}),
  }

  if (data.status === 'paid' && data.paidAt === undefined) normalized.paidAt = new Date()
  if (data.status && data.status !== 'paid') normalized.paidAt = null
  return normalized
}

export async function listInvoices(request, reply) {
  const query = parseRequest(listInvoiceQuerySchema, request.query, reply)
  if (!query) return
  const where = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.customerId ? { customerId: query.customerId } : {}),
    ...(query.q ? { customer: { is: { OR: [
      { name: { contains: query.q, mode: 'insensitive' } },
      { email: { contains: query.q, mode: 'insensitive' } },
    ] } } } : {}),
  }
  return paginatedFindMany(prisma.invoice, {
    where,
    include: invoiceInclude,
    orderBy: [{ issuedAt: 'desc' }, { id: 'desc' }],
    page: query.page,
    limit: query.limit,
  })
}

export async function getInvoice(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  const invoice = await prisma.invoice.findUnique({ where: { id: params.id }, include: invoiceInclude })
  if (!invoice) return reply.code(404).send({ error: 'Invoice not found' })
  return invoice
}

export async function createInvoice(request, reply) {
  const data = parseRequest(createInvoiceSchema, request.body, reply, 'Invalid invoice data')
  if (!data) return
  const customer = await prisma.customer.findUnique({ where: { id: data.customerId }, select: { id: true } })
  if (!customer) return reply.code(404).send({ error: 'Customer not found' })
  try {
    const invoice = await withActivity(prisma, async (tx) => {
      const value = await tx.invoice.create({ data: invoiceData(data), include: invoiceInclude })
      return { value, activity: { type: 'invoice_created', message: `Invoice created for ${value.customer.name}` } }
    })
    return reply.code(201).send(invoice)
  } catch (error) {
    return handlePrismaError(error, reply, 'Invoice')
  }
}

export async function updateInvoice(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  const data = parseRequest(updateInvoiceSchema, request.body, reply, 'Invalid invoice data')
  if (!data) return
  if (data.customerId) {
    const customer = await prisma.customer.findUnique({ where: { id: data.customerId }, select: { id: true } })
    if (!customer) return reply.code(404).send({ error: 'Customer not found' })
  }
  try {
    return await withActivity(prisma, async (tx) => {
      const value = await tx.invoice.update({ where: { id: params.id }, data: invoiceData(data), include: invoiceInclude })
      const type = data.status === 'paid' ? 'invoice_paid' : 'invoice_updated'
      const message = data.status === 'paid'
        ? `Invoice paid for ${value.customer.name}`
        : `Invoice updated for ${value.customer.name}`
      return { value, activity: { type, message } }
    })
  } catch (error) {
    return handlePrismaError(error, reply, 'Invoice')
  }
}

export async function deleteInvoice(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  try {
    await withActivity(prisma, async (tx) => {
      const value = await tx.invoice.delete({ where: { id: params.id }, include: invoiceInclude })
      return { value, activity: { type: 'invoice_deleted', message: `Invoice deleted for ${value.customer.name}` } }
    })
    return reply.code(204).send()
  } catch (error) {
    return handlePrismaError(error, reply, 'Invoice')
  }
}
