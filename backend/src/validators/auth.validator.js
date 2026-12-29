import { z } from 'zod'

const emailSchema = z.string().trim().toLowerCase().email().max(320)
const passwordSchema = z.string().min(12).max(72).refine(
  (password) => Buffer.byteLength(password, 'utf8') <= 72,
  'Password must be at most 72 UTF-8 bytes for bcrypt',
)

export const bootstrapAdminSchema = z.object({
  name: z.string().trim().min(2).max(200),
  email: emailSchema,
  password: passwordSchema,
}).strict()

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(72).refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'Password must be at most 72 UTF-8 bytes for bcrypt',
  ),
}).strict()

export const updateUserRoleSchema = z.object({
  role: z.enum(['Admin', 'Manager', 'Viewer']),
}).strict()

export const userIdParamsSchema = z.object({ id: z.string().min(1) }).strict()
