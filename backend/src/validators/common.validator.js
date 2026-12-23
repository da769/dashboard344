import { z } from 'zod'

export const idParamsSchema = z.object({ id: z.string().min(1) })

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(200).optional(),
}).strict()

export const customerStatusSchema = z.enum(['active', 'inactive'])
export const projectStatusSchema = z.enum(['planned', 'in_progress', 'completed'])
export const invoiceStatusSchema = z.enum(['pending', 'paid', 'overdue'])
