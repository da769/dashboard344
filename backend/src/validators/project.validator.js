import { z } from 'zod'

export const updateProjectSchema = z.object({
  status: z.enum(['planned', 'in_progress', 'completed']).optional(),
  progress: z.number().int().min(0).max(100).optional(),
  dueDate: z.string().date().optional(),
})
