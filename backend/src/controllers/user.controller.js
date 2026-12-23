import { prisma } from '../config/db.js'
import { publicUser } from '../auth.js'
import { parseRequest, withActivity } from '../http.js'
import { updateUserRoleSchema, userIdParamsSchema } from '../validators/auth.validator.js'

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
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      })
      return {
        value,
        activity: { type: 'user_role_changed', message: `Access role changed for ${value.name}` },
      }
    })
    return { user: publicUser(user) }
  } catch (error) {
    if (error?.code === 'P2025') return reply.code(404).send({ error: 'User not found' })
    throw error
  }
}
