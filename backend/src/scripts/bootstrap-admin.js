import 'dotenv/config'
import bcrypt from 'bcrypt'
import { prisma } from '../config/db.js'
import { bootstrapAdminSchema } from '../validators/auth.validator.js'

async function bootstrapAdmin() {
  const input = bootstrapAdminSchema.safeParse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  })
  if (!input.success) throw new Error('ADMIN_NAME, ADMIN_EMAIL, and a valid ADMIN_PASSWORD are required')

  const existingAdminCount = await prisma.user.count({ where: { role: 'Admin' } })
  if (existingAdminCount > 0) throw new Error('An Admin account already exists')

  const workspace = await prisma.workspace.findFirst({ orderBy: { createdAt: 'asc' } })
  if (!workspace) throw new Error('No workspace exists; deploy database migrations first')

  const passwordHash = await bcrypt.hash(input.data.password, 12)
  await prisma.user.upsert({
    where: { email: input.data.email },
    create: {
      name: input.data.name,
      email: input.data.email,
      passwordHash,
      role: 'Admin',
      workspaceId: workspace.id,
    },
    update: {
      name: input.data.name,
      passwordHash,
      role: 'Admin',
      tokenVersion: { increment: 1 },
    },
  })
}

try {
  await bootstrapAdmin()
  console.log('Initial Admin account is ready.')
} catch {
  console.error('Admin bootstrap failed. Check the environment and database state.')
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
