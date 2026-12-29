import { prisma } from '../config/db.js'
import { parseRequest } from '../http.js'
import { createWorkspaceSchema } from '../validators/workspace.validator.js'

export async function listWorkspaces() {
  return prisma.workspace.findMany({
    select: { id: true, name: true, createdAt: true, _count: { select: { users: true, customers: true } } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
}

export async function createWorkspace(request, reply) {
  const data = parseRequest(createWorkspaceSchema, request.body, reply, 'Invalid workspace data')
  if (!data) return
  const workspace = await prisma.workspace.create({ data })
  return reply.code(201).send(workspace)
}
