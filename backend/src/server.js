
import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import { z } from 'zod'

import { store } from './store.js'
import {
  prisma,
  connectDatabase,
  disconnectDatabase
} from './config/db.js'

// --------------------------------------------------
// SERVER CONFIGURATION
// --------------------------------------------------

const app = Fastify({
  logger: true
})

const port = Number(process.env.PORT || 4000)
const host = process.env.HOST || '127.0.0.1'

await app.register(cors, {
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173'
})


// --------------------------------------------------
// HEALTH CHECK
// --------------------------------------------------

app.get('/health', async (request, reply) => {
  try {
    await prisma.$queryRaw`SELECT 1`

    return {
      status: 'ok',
      service: 'northstar-dashboard-api',
      database: 'connected',
      timestamp: new Date().toISOString()
    }
  } catch (error) {
    request.log.error(error)

    return reply.code(503).send({
      status: 'error',
      database: 'disconnected'
    })
  }
})


// --------------------------------------------------
// DASHBOARD ENDPOINTS
// --------------------------------------------------

app.get('/api/dashboard/summary', async () => {
  return store.getSummary()
})

app.get('/api/activity', async () => {
  return store.listActivity()
})


// --------------------------------------------------
// CUSTOMER ENDPOINTS
// --------------------------------------------------

const customerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  status: z.enum(['active', 'inactive']).default('active')
})

app.get('/api/customers', async () => {
  const customers = await prisma.customer.findMany({
    orderBy: {
      createdAt: 'desc'
    }
  })

  return {
    data: customers
  }
})

app.post('/api/customers', async (request, reply) => {
  const result = customerSchema.safeParse(request.body)

  if (!result.success) {
    return reply.code(400).send({
      error: 'Invalid customer data',
      details: result.error.flatten()
    })
  }

  try {
    const customer = await prisma.customer.create({
      data: result.data
    })

    return reply.code(201).send(customer)
  } catch (error) {
    if (error.code === 'P2002') {
      return reply.code(409).send({
        error: 'A customer with this email already exists'
      })
    }

    throw error
  }
})


// --------------------------------------------------
// PROJECT ENDPOINTS
// --------------------------------------------------

const projectSchema = z.object({
  status: z.enum([
    'planned',
    'in_progress',
    'completed'
  ]).optional(),

  progress: z.number().int().min(0).max(100).optional(),

  dueDate: z.string().date().optional()
}).refine(
  data => Object.keys(data).length > 0,
  { message: 'At least one field must be provided' }
)

app.get('/api/projects', async () => {
  const projects = await prisma.project.findMany({
    include: {
      customer: true
    },
    orderBy: {
      id: 'desc'
    }
  })

  return {
    data: projects
  }
})

app.patch('/api/projects/:id', async (request, reply) => {
  const result = projectSchema.safeParse(request.body)

  if (!result.success) {
    return reply.code(400).send({
      error: 'Invalid project data',
      details: result.error.flatten()
    })
  }

  try {
    const project = await prisma.project.update({
      where: {
        id: request.params.id
      },

      data: {
        ...result.data,
        ...(result.data.dueDate
          ? { dueDate: new Date(result.data.dueDate) }
          : {})
      }
    })

    return project
  } catch (error) {
    if (error.code === 'P2025') {
      return reply.code(404).send({
        error: 'Project not found'
      })
    }

    throw error
  }
})


// --------------------------------------------------
// INVOICE ENDPOINTS
// --------------------------------------------------

app.get('/api/invoices', async () => {
  const invoices = await prisma.invoice.findMany({
    include: {
      customer: true
    },
    orderBy: {
      issuedAt: 'desc'
    }
  })

  return {
    data: invoices
  }
})


// --------------------------------------------------
// GLOBAL ERROR HANDLER
// --------------------------------------------------

app.setErrorHandler((error, request, reply) => {
  request.log.error(error)

  return reply.code(error.statusCode || 500).send({
    error: 'Internal server error'
  })
})


// --------------------------------------------------
// DATABASE CONNECTION AND SERVER STARTUP
// --------------------------------------------------

try {
  await connectDatabase()

  await app.listen({
    port,
    host
  })

  app.log.info(`Server running at http://${host}:${port}`)
} catch (error) {
  app.log.error(error)

  await disconnectDatabase()

  process.exit(1)
}


// --------------------------------------------------
// GRACEFUL SERVER SHUTDOWN
// --------------------------------------------------

let isShuttingDown = false

const shutdown = async () => {
  if (isShuttingDown) return

  isShuttingDown = true

  app.log.info('Shutting down server...')

  try {
    await app.close()
    await disconnectDatabase()

    app.log.info('Server and database connections closed')
  } catch (error) {
    app.log.error(error)
    process.exitCode = 1
  }
}

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
