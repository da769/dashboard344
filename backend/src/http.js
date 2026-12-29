export function parseRequest(schema, value, reply, message = 'Invalid request') {
  const result = schema.safeParse(value)
  if (result.success) return result.data

  reply.code(400).send({ error: message, details: result.error.flatten() })
  return null
}

export async function paginatedFindMany(model, {
  where,
  orderBy,
  include,
  page,
  limit,
}) {
  const [total, data] = await Promise.all([
    model.count({ where }),
    model.findMany({
      where,
      orderBy,
      include,
      skip: (page - 1) * limit,
      take: limit,
    }),
  ])

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  }
}

export async function withActivity(prisma, mutation) {
  return prisma.$transaction(async (tx) => {
    const { value, activity } = await mutation(tx)
    if (activity) await tx.activity.create({ data: activity })
    return value
  })
}

export function handlePrismaError(error, reply, resource) {
  if (error?.code === 'P2002') {
    if (resource === 'Customer') {
      return reply.code(409).send({ error: 'A customer with this email already exists' })
    }
    return reply.code(409).send({ error: `${resource} conflicts with an existing record` })
  }
  if (error?.code === 'P2025') {
    return reply.code(404).send({ error: `${resource} not found` })
  }
  if (error?.code === 'P2003') {
    return reply.code(409).send({ error: 'The operation conflicts with related records' })
  }
  throw error
}
