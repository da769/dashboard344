import { prisma } from '../config/db.js'
import { handlePrismaError, paginatedFindMany, parseRequest, withActivity } from '../http.js'
import { idParamsSchema } from '../validators/common.validator.js'
import { createCustomerSchema, listCustomerQuerySchema, updateCustomerSchema } from '../validators/customer.validator.js'

export async function listCustomers(request, reply) {
  const query = parseRequest(listCustomerQuerySchema, request.query, reply)
  if (!query) return
  const where = {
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
  const customer = await prisma.customer.findUnique({ where: { id: params.id } })
  if (!customer) return reply.code(404).send({ error: 'Customer not found' })
  return customer
}

export async function createCustomer(request, reply) {
  const data = parseRequest(createCustomerSchema, request.body, reply, 'Invalid customer data')
  if (!data) return
  try {
    const customer = await withActivity(prisma, async (tx) => {
      const value = await tx.customer.create({ data })
      return { value, activity: { type: 'customer_created', message: `Customer created: ${value.name}` } }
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
    return await withActivity(prisma, async (tx) => {
      const value = await tx.customer.update({ where: { id: params.id }, data })
      return { value, activity: { type: 'customer_updated', message: `Customer updated: ${value.name}` } }
    })
  } catch (error) {
    return handlePrismaError(error, reply, 'Customer')
  }
}

export async function deleteCustomer(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  try {
    await withActivity(prisma, async (tx) => {
      const value = await tx.customer.delete({ where: { id: params.id } })
      return { value, activity: { type: 'customer_deleted', message: `Customer deleted: ${value.name}` } }
    })
    return reply.code(204).send()
  } catch (error) {
    return handlePrismaError(error, reply, 'Customer')
  }
}
