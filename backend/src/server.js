import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import { prisma } from './config/db.js'
import customerRoutes from './routes/customer.routes.js'
import projectRoutes from './routes/project.routes.js'
import invoiceRoutes from './routes/invoice.routes.js'
import dashboardRoutes from './routes/dashboard.routes.js'
import authRoutes from './routes/auth.routes.js'

const app = Fastify({ logger: true })
const port = Number(process.env.PORT || 4000)

const host = process.env.HOST || '0.0.0.0'
//const host = process.env.HOST || '127.0.0.1'

await app.register(cors, { origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' })

app.get('/health', async () => ({ status: 'ok', service: 'northstar-dashboard-api', timestamp: new Date().toISOString() }))

await app.register(dashboardRoutes)
await app.register(customerRoutes)
await app.register(projectRoutes)
await app.register(invoiceRoutes)
await app.register(authRoutes)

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
