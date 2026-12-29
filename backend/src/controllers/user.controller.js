import { prisma } from '../config/db.js'
import bcrypt from 'bcrypt'
import { publicUser } from '../auth.js'
import { parseRequest, withActivity } from '../http.js'
import { updateUserRoleSchema, userIdParamsSchema } from '../validators/auth.validator.js'
import { createUserSchema } from '../validators/workspace.validator.js'

export async function createUser(request, reply) {
  const data = parseRequest(createUserSchema, request.body, reply, 'Invalid staff account data')
  if (!data) return
  const workspace = await prisma.workspace.findUnique({ where: { id: data.workspaceId }, select: { id: true } })
  if (!workspace) return reply.code(404).send({ error: 'Workspace not found' })

  try {
    const passwordHash = await bcrypt.hash(data.password, 12)
    const user = await withActivity(prisma, async (tx) => {
      const value = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash,
          role: data.role,
          workspaceId: data.workspaceId,
        },
        select: { id: true, name: true, email: true, role: true, workspaceId: true, createdAt: true },
      })
      return {
        value,
        activity: { workspaceId: data.workspaceId, type: 'user_created', message: `Staff account created: ${value.name}` },
      }
    })
    return reply.code(201).send({ user: publicUser(user) })
  } catch (error) {
    if (error?.code === 'P2002') return reply.code(409).send({ error: 'An account with this email already exists' })
    throw error
  }
}

export async function updateUserRole(request, reply) {
  const params = parseRequest(userIdParamsSchema, request.params, reply)
  if (!params) return
  const data = parseRequest(updateUserRoleSchema, request.body, reply, 'Invalid role data')
  if (!data) return

  try {
    const user = await withActivity(prisma, async (tx) => {
      const value = await tx.user.update({
        where: { id: params.id },
        data: { role: data.role, tokenVersion: { increment: 1 } },
        select: { id: true, name: true, email: true, role: true, workspaceId: true, createdAt: true },
      })
      return {
        value,
        activity: { workspaceId: value.workspaceId, type: 'user_role_changed', message: `Access role changed for ${value.name}` },
      }
    })
    return { user: publicUser(user) }
  } catch (error) {
    if (error?.code === 'P2025') return reply.code(404).send({ error: 'User not found' })
    throw error
  }
}
