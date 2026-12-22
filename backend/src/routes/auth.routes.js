export default async function authRoutes(app) {
  app.post('/api/auth/login', async (_request, reply) => {
    return reply.code(501).send({ error: 'Authentication is not implemented yet' })
  })
}
