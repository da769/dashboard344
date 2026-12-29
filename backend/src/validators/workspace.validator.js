import { z } from 'zod'

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(200),
}).strict()

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(200),
  email: z.string().trim().toLowerCase().email().max(320),
  password: z.string().min(12).max(72).refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'Password must be at most 72 UTF-8 bytes for bcrypt',
  ),
  role: z.enum(['Admin', 'Manager', 'Viewer']).default('Viewer'),
  workspaceId: z.string().min(1),
}).strict()
