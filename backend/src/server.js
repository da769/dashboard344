import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import { z } from 'zod'
import { store } from './store.js'
import { prisma } from './db.js'

const app = Fastify({ logger: true })
const port = Number(process.env.PORT || 4000)
const host = process.env.HOST || '127.0.0.1'

await app.register(cors, { origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' })

app.get('/health', async () => ({ status: 'ok', service: 'northstar-dashboard-api', timestamp: new Date().toISOString() }))

app.get('/api/dashboard/summary', async () => store.getSummary())
app.get('/api/activity', async () => store.listActivity())

app.get('/api/customers', async () => ({ data: await prisma.customer.findMany({ orderBy: { createdAt: 'desc' } }) }))
app.post('/api/customers', async (request, reply) => {
  const result = z.object({ name: z.string().min(2), email: z.string().email(), status: z.enum(['active', 'inactive']).default('active') }).safeParse(request.body)
  if (!result.success) return reply.code(400).send({ error: 'Invalid customer data', details: result.error.flatten() })
  const customer = await prisma.customer.create({ data: result.data })
  return reply.code(201).send(customer)
})

app.get('/api/projects', async () => ({ data: await prisma.project.findMany({ include: { customer: true } }) }))
app.patch('/api/projects/:id', async (request, reply) => {
  const result = z.object({ status: z.enum(['planned', 'in_progress', 'completed']).optional(), progress: z.number().min(0).max(100).optional(), dueDate: z.string().date().optional() }).safeParse(request.body)
  if (!result.success) return reply.code(400).send({ error: 'Invalid project data', details: result.error.flatten() })
  try {
    return await prisma.project.update({ where: { id: request.params.id }, data: { ...result.data, ...(result.data.dueDate ? { dueDate: new Date(result.data.dueDate) } : {}) } })
  } catch (error) {
    if (error.code === 'P2025') return reply.code(404).send({ error: 'Project not found' })
    throw error
  }
})

app.get('/api/invoices', async () => ({ data: await prisma.invoice.findMany({ include: { customer: true } }) }))

app.setErrorHandler((error, request, reply) => {
  request.log.error(error)
  return reply.code(error.statusCode || 500).send({ error: 'Internal server error' })
})

try {
  await app.listen({ port, host })
} catch (error) {
  app.log.error(error)
  process.exit(1)
}

const shutdown = async () => {
  await app.close()
  await prisma.$disconnect()
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
