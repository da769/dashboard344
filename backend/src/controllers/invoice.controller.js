import { prisma } from '../config/db.js'
import { handlePrismaError, paginatedFindMany, parseRequest, withActivity } from '../http.js'
import { idParamsSchema } from '../validators/common.validator.js'
import { createInvoiceSchema, listInvoiceQuerySchema, updateInvoiceSchema } from '../validators/invoice.validator.js'
import { tenantWhere } from '../auth.js'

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
    ...tenantWhere(request.user),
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
  const invoice = await prisma.invoice.findFirst({ where: tenantWhere(request.user, { id: params.id }), include: invoiceInclude })
  if (!invoice) return reply.code(404).send({ error: 'Invoice not found' })
  return invoice
}

export async function createInvoice(request, reply) {
  const data = parseRequest(createInvoiceSchema, request.body, reply, 'Invalid invoice data')
  if (!data) return
  const customer = await prisma.customer.findFirst({ where: tenantWhere(request.user, { id: data.customerId }), select: { id: true, workspaceId: true } })
  if (!customer) return reply.code(404).send({ error: 'Customer not found' })
  try {
    const invoice = await withActivity(prisma, async (tx) => {
      const value = await tx.invoice.create({ data: { ...invoiceData(data), workspaceId: customer.workspaceId }, include: invoiceInclude })
      return { value, activity: { workspaceId: value.workspaceId, type: 'invoice_created', message: `Invoice created for ${value.customer.name}` } }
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
  try {
    const result = await withActivity(prisma, async (tx) => {
      const previous = await tx.invoice.findFirst({ where: tenantWhere(request.user, { id: params.id }), select: { workspaceId: true } })
      if (!previous) return { missing: true }
      const customer = data.customerId
        ? await tx.customer.findFirst({ where: tenantWhere(request.user, { id: data.customerId }), select: { id: true, workspaceId: true } })
        : null
      if (data.customerId && !customer) return { customerMissing: true }
      const updated = await tx.invoice.updateMany({
        where: tenantWhere(request.user, { id: params.id }),
        data: { ...invoiceData(data), ...(customer ? { workspaceId: customer.workspaceId } : {}) },
      })
      if (!updated.count) return { missing: true }
      const value = await tx.invoice.findUnique({ where: { id: params.id }, include: invoiceInclude })
      const type = data.status === 'paid' ? 'invoice_paid' : 'invoice_updated'
      const message = data.status === 'paid'
        ? `Invoice paid for ${value.customer.name}`
        : `Invoice updated for ${value.customer.name}`
      return { value, activity: { workspaceId: value.workspaceId, type, message } }
    })
    if (result?.missing) return reply.code(404).send({ error: 'Invoice not found' })
    if (result?.customerMissing) return reply.code(404).send({ error: 'Customer not found' })
    return result
  } catch (error) {
    return handlePrismaError(error, reply, 'Invoice')
  }
}

export async function deleteInvoice(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  try {
    const result = await withActivity(prisma, async (tx) => {
      const value = await tx.invoice.findFirst({ where: tenantWhere(request.user, { id: params.id }), include: invoiceInclude })
      if (!value) return { missing: true }
      const deleted = await tx.invoice.deleteMany({ where: tenantWhere(request.user, { id: params.id }) })
      if (!deleted.count) return { missing: true }
      return { value, activity: { workspaceId: value.workspaceId, type: 'invoice_deleted', message: `Invoice deleted for ${value.customer.name}` } }
    })
    if (result?.missing) return reply.code(404).send({ error: 'Invoice not found' })
    return reply.code(204).send()
  } catch (error) {
    return handlePrismaError(error, reply, 'Invoice')
  }
}
