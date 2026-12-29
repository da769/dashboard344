import { prisma } from '../config/db.js'
import { handlePrismaError, paginatedFindMany, parseRequest, withActivity } from '../http.js'
import { idParamsSchema } from '../validators/common.validator.js'
import { createProjectSchema, listProjectQuerySchema, updateProjectSchema } from '../validators/project.validator.js'
import { tenantWhere } from '../auth.js'

const projectInclude = { customer: true }

function projectData(data, previousStatus) {
  return {
    ...data,
    ...(typeof data.dueDate === 'string' ? { dueDate: new Date(data.dueDate) } : {}),
    ...(data.status === 'completed' && previousStatus !== 'completed' ? { completedAt: new Date() } : {}),
    ...(data.status && data.status !== 'completed' ? { completedAt: null } : {}),
  }
}

export async function listProjects(request, reply) {
  const query = parseRequest(listProjectQuerySchema, request.query, reply)
  if (!query) return
  const where = {
    ...tenantWhere(request.user),
    ...(query.status ? { status: query.status } : {}),
    ...(query.customerId ? { customerId: query.customerId } : {}),
    ...(query.q ? { name: { contains: query.q, mode: 'insensitive' } } : {}),
  }
  return paginatedFindMany(prisma.project, {
    where,
    include: projectInclude,
    orderBy: [{ id: 'desc' }],
    page: query.page,
    limit: query.limit,
  })
}

export async function getProject(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  const project = await prisma.project.findFirst({ where: tenantWhere(request.user, { id: params.id }), include: projectInclude })
  if (!project) return reply.code(404).send({ error: 'Project not found' })
  return project
}

export async function createProject(request, reply) {
  const data = parseRequest(createProjectSchema, request.body, reply, 'Invalid project data')
  if (!data) return
  const customer = await prisma.customer.findFirst({ where: tenantWhere(request.user, { id: data.customerId }), select: { id: true, workspaceId: true } })
  if (!customer) return reply.code(404).send({ error: 'Customer not found' })
  try {
    const project = await withActivity(prisma, async (tx) => {
      const value = await tx.project.create({ data: { ...projectData(data), workspaceId: customer.workspaceId }, include: projectInclude })
      return { value, activity: { workspaceId: value.workspaceId, type: 'project_created', message: `Project created: ${value.name}` } }
    })
    return reply.code(201).send(project)
  } catch (error) {
    return handlePrismaError(error, reply, 'Project')
  }
}

export async function updateProject(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  const data = parseRequest(updateProjectSchema, request.body, reply, 'Invalid project data')
  if (!data) return
  try {
    const result = await withActivity(prisma, async (tx) => {
      const previous = await tx.project.findFirst({ where: tenantWhere(request.user, { id: params.id }), select: { status: true, workspaceId: true } })
      if (!previous) return { missing: true }
      const customer = data.customerId
        ? await tx.customer.findFirst({ where: tenantWhere(request.user, { id: data.customerId }), select: { id: true, workspaceId: true } })
        : null
      if (data.customerId && !customer) return { customerMissing: true }
      const updated = await tx.project.updateMany({
        where: tenantWhere(request.user, { id: params.id }),
        data: { ...projectData(data, previous.status), ...(customer ? { workspaceId: customer.workspaceId } : {}) },
      })
      if (!updated.count) return { missing: true }
      const value = await tx.project.findUnique({ where: { id: params.id }, include: projectInclude })
      return { value, activity: { workspaceId: value.workspaceId, type: 'project_updated', message: `Project updated: ${value.name}` } }
    })
    if (result?.missing) return reply.code(404).send({ error: 'Project not found' })
    if (result?.customerMissing) return reply.code(404).send({ error: 'Customer not found' })
    return result
  } catch (error) {
    return handlePrismaError(error, reply, 'Project')
  }
}

export async function deleteProject(request, reply) {
  const params = parseRequest(idParamsSchema, request.params, reply)
  if (!params) return
  try {
    const result = await withActivity(prisma, async (tx) => {
      const value = await tx.project.findFirst({ where: tenantWhere(request.user, { id: params.id }) })
      if (!value) return { missing: true }
      const deleted = await tx.project.deleteMany({ where: tenantWhere(request.user, { id: params.id }) })
      if (!deleted.count) return { missing: true }
      return { value, activity: { workspaceId: value.workspaceId, type: 'project_deleted', message: `Project deleted: ${value.name}` } }
    })
    if (result?.missing) return reply.code(404).send({ error: 'Project not found' })
    return reply.code(204).send()
  } catch (error) {
    return handlePrismaError(error, reply, 'Project')
  }
}
