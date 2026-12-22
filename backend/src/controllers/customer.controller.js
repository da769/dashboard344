import { prisma } from '../config/db.js'
import { createCustomerSchema } from '../validators/customer.validator.js'

export async function listCustomers() {
  return { data: await prisma.customer.findMany({ orderBy: { createdAt: 'desc' } }) }
}

export async function createCustomer(request, reply) {
  const result = createCustomerSchema.safeParse(request.body)
  if (!result.success) {
    return reply.code(400).send({ error: 'Invalid customer data', details: result.error.flatten() })
  }

  const customer = await prisma.customer.create({ data: result.data })
  return reply.code(201).send(customer)
}
