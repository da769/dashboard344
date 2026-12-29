import bcrypt from 'bcrypt'
import { randomBytes } from 'node:crypto'
import { prisma } from '../config/db.js'
import { createAccessToken, publicUser } from '../auth.js'
import { parseRequest } from '../http.js'
import { loginSchema } from '../validators/auth.validator.js'

const PASSWORD_COST = 12
const dummyPasswordHash = bcrypt.hash(randomBytes(32).toString('base64url'), PASSWORD_COST)

export async function login(request, reply) {
  const data = parseRequest(loginSchema, request.body, reply, 'Invalid login data')
  if (!data) return

  const user = await prisma.user.findUnique({ where: { email: data.email } })
  const validPassword = user
    ? await bcrypt.compare(data.password, user.passwordHash)
    : await bcrypt.compare(data.password, await dummyPasswordHash)

  if (!user || !validPassword) return reply.code(401).send({ error: 'Invalid email or password' })

  const safeUser = publicUser(user)
  return reply.send({
    accessToken: createAccessToken(user),
    tokenType: 'Bearer',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    user: safeUser,
  })
}

export async function getProfile(request) {
  return { user: publicUser(request.user) }
}

export async function logout(request, reply) {
  await prisma.user.update({
    where: { id: request.user.id },
    data: { tokenVersion: { increment: 1 } },
    select: { id: true },
  })
  return reply.code(204).send()
}

