import jwt from 'jsonwebtoken'
import { prisma } from './config/db.js'

const issuer = 'northstar-dashboard-api'
const audience = 'northstar-dashboard-client'

function authConfiguration() {
  const secret = process.env.JWT_SECRET
  const expiresIn = process.env.JWT_EXPIRES_IN || '15m'
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 bytes')
  }
  if (!/^[1-9]\d*(?:s|m|h|d|w)$/.test(expiresIn)) {
    throw new Error('JWT_EXPIRES_IN must be a positive duration such as 15m')
  }
  return { secret, expiresIn }
}

export function assertAuthConfiguration() {
  authConfiguration()
}

export function createAccessToken(user) {
  const { secret, expiresIn } = authConfiguration()
  return jwt.sign(
    { ver: user.tokenVersion },
    secret,
    {
      algorithm: 'HS256',
      subject: user.id,
      issuer,
      audience,
      expiresIn,
    },
  )
}

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    workspaceId: user.workspaceId,
    createdAt: user.createdAt,
  }
}

export async function authenticate(request, reply) {
  const header = request.headers.authorization
  const match = typeof header === 'string' ? /^Bearer\s+(.+)$/i.exec(header) : null
  if (!match) return reply.code(401).send({ error: 'Authentication required' })

  let claims
  try {
    claims = jwt.verify(match[1], authConfiguration().secret, {
      algorithms: ['HS256'],
      issuer,
      audience,
    })
  } catch {
    return reply.code(401).send({ error: 'Invalid or expired access token' })
  }

  if (!claims || typeof claims === 'string' || typeof claims.sub !== 'string' || !Number.isInteger(claims.ver)) {
    return reply.code(401).send({ error: 'Invalid or expired access token' })
  }

  const user = await prisma.user.findUnique({
    where: { id: claims.sub },
    select: { id: true, name: true, email: true, role: true, workspaceId: true, tokenVersion: true, createdAt: true },
  })
  if (!user || user.tokenVersion !== claims.ver) {
    return reply.code(401).send({ error: 'Invalid or revoked access token' })
  }

  request.user = user
}

export function requireRole(...roles) {
  return async function authorize(request, reply) {
    if (!request.user) return reply.code(401).send({ error: 'Authentication required' })
    if (!roles.includes(request.user.role)) {
      return reply.code(403).send({ error: 'Insufficient permissions' })
    }
  }
}

export function tenantWhere(user, where = {}) {
  return user.role === 'Admin' ? where : { ...where, workspaceId: user.workspaceId }
}
