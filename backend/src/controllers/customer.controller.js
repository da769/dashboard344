import { prisma } from '../config/db.js'
import { handlePrismaError, paginatedFindMany, parseRequest, withActivity } from '../http.js'
import { idParamsSchema } from '../validators/common.validator.js'
import { createCustomerSchema, listCustomerQuerySchema, updateCustomerSchema } from '../validators/customer.validator.js'
import { tenantWhere } from '../auth.js'

export async function listCustomers(request, reply) {
  const query = parseRequest(listCustomerQuerySchema, request.query, reply)
  if (!query) return
  const where = {
    ...tenantWhere(request.user),
    ...(query.status ? { status: query.status } : {}),
    ...(query.q ? { OR: [
      { name: { contains: query.q, mode: 'insensitive' } },
      { email: { contains: query.q, mode: 'insensitive' } },
    ] } : {}),
  }
  return paginatedFindMany(prisma.customer, {
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    page: query.page,
    limit: query.limit,
  })
}

export async function getCustomer(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  const customer = await prisma.customer.findFirst({ where: tenantWhere(request.user, { id: params.id }) })
  if (!customer) return reply.code(404).send({ error: 'Customer not found' })
  return customer
}

export async function createCustomer(request, reply) {
  const data = parseRequest(createCustomerSchema, request.body, reply, 'Invalid customer data')
  if (!data) return
  try {
    const customer = await withActivity(prisma, async (tx) => {
      const workspaceId = request.user.role === 'Admin' ? (data.workspaceId ?? request.user.workspaceId) : request.user.workspaceId
      const value = await tx.customer.create({ data: { ...data, workspaceId } })
      return { value, activity: { workspaceId, type: 'customer_created', message: `Customer created: ${value.name}` } }
    })
    return reply.code(201).send(customer)
  } catch (error) {
    return handlePrismaError(error, reply, 'Customer')
  }
}

export async function updateCustomer(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  const data = parseRequest(updateCustomerSchema, request.body, reply, 'Invalid customer data')
  if (!data) return
  try {
    const customer = await withActivity(prisma, async (tx) => {
      const existing = await tx.customer.findFirst({ where: tenantWhere(request.user, { id: params.id }), select: { workspaceId: true } })
      if (!existing) return { missing: true }
      const value = await tx.customer.update({ where: { id: params.id }, data })
      return { value, activity: { workspaceId: value.workspaceId, type: 'customer_updated', message: `Customer updated: ${value.name}` } }
    })
    if (customer?.missing) return reply.code(404).send({ error: 'Customer not found' })
    return customer
  } catch (error) {
    return handlePrismaError(error, reply, 'Customer')
  }
}

export async function deleteCustomer(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  try {
    const customer = await withActivity(prisma, async (tx) => {
      const value = await tx.customer.findFirst({ where: tenantWhere(request.user, { id: params.id }) })
      if (!value) return { missing: true }
      await tx.customer.delete({ where: { id: params.id } })
      return { value, activity: { workspaceId: value.workspaceId, type: 'customer_deleted', message: `Customer deleted: ${value.name}` } }
    })
    if (customer?.missing) return reply.code(404).send({ error: 'Customer not found' })
    return reply.code(204).send()
  } catch (error) {
    return handlePrismaError(error, reply, 'Customer')
  }
}
