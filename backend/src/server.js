
import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'

import dashboardRoutes from './routes/dashboard.routes.js'
import customerRoutes from './routes/customer.routes.js'
import projectRoutes from './routes/project.routes.js'
import invoiceRoutes from './routes/invoice.routes.js'
import authRoutes from './routes/auth.routes.js'
import userRoutes from './routes/user.routes.js'
import workspaceRoutes from './routes/workspace.routes.js'
import { assertAuthConfiguration } from './auth.js'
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
app.decorateRequest('user', null)

assertAuthConfiguration()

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
// DATABASE-BACKED RESOURCE ROUTES
// --------------------------------------------------

await app.register(dashboardRoutes)
await app.register(authRoutes)
await app.register(userRoutes)
await app.register(workspaceRoutes)
await app.register(customerRoutes)
await app.register(projectRoutes)
await app.register(invoiceRoutes)


// --------------------------------------------------
// GLOBAL ERROR HANDLER
// --------------------------------------------------

app.setErrorHandler((error, request, reply) => {
  if (error.validation) {
    return reply.code(400).send({ error: 'Invalid request', details: error.validation })
  }

  request.log.error(error)

  const statusCode = error.statusCode >= 400 && error.statusCode < 500
    ? error.statusCode
    : 500

  return reply.code(statusCode).send({
    error: statusCode === 500 ? 'Internal server error' : 'Invalid request',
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
