import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import { z } from 'zod'
import { store } from './store.js'

const app = Fastify({ logger: true })
const port = Number(process.env.PORT || 4000)
const host = process.env.HOST || '127.0.0.1'

await app.register(cors, { origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' })

app.get('/health', async () => ({ status: 'ok', service: 'northstar-dashboard-api', timestamp: new Date().toISOString() }))

app.get('/api/dashboard/summary', async () => store.getSummary())
app.get('/api/activity', async () => store.listActivity())

app.get('/api/customers', async () => ({ data: store.listCustomers() }))
app.post('/api/customers', async (request, reply) => {
  const result = z.object({ name: z.string().min(2), email: z.string().email(), status: z.enum(['active', 'inactive']).default('active') }).safeParse(request.body)
  if (!result.success) return reply.code(400).send({ error: 'Invalid customer data', details: result.error.flatten() })
  return reply.code(201).send(store.createCustomer(result.data))
})

app.get('/api/projects', async () => ({ data: store.listProjects() }))
app.patch('/api/projects/:id', async (request, reply) => {
  const result = z.object({ status: z.enum(['planned', 'in_progress', 'completed']).optional(), progress: z.number().min(0).max(100).optional(), dueDate: z.string().date().optional() }).safeParse(request.body)
  if (!result.success) return reply.code(400).send({ error: 'Invalid project data', details: result.error.flatten() })
  const project = store.updateProject(request.params.id, result.data)
  if (!project) return reply.code(404).send({ error: 'Project not found' })
  return project
})

app.get('/api/invoices', async () => ({ data: store.listInvoices() }))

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
