import { prisma } from '../config/db.js'
import { updateProjectSchema } from '../validators/project.validator.js'

export async function listProjects() {
  return { data: await prisma.project.findMany({ include: { customer: true } }) }
}

export async function updateProject(request, reply) {
  const result = updateProjectSchema.safeParse(request.body)
  if (!result.success) {
    return reply.code(400).send({ error: 'Invalid project data', details: result.error.flatten() })
  }

  const data = {
    ...result.data,
    ...(result.data.dueDate ? { dueDate: new Date(result.data.dueDate) } : {}),
  }

  try {
    return await prisma.project.update({ where: { id: request.params.id }, data })
  } catch (error) {
    if (error.code === 'P2025') return reply.code(404).send({ error: 'Project not found' })
    throw error
  }
}
