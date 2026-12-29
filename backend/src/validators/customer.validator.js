import { z } from 'zod'
import { customerStatusSchema, paginationSchema } from './common.validator.js'

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2).max(200),
  email: z.string().trim().toLowerCase().email().max(320),
  status: customerStatusSchema.default('active'),
  workspaceId: z.string().min(1).optional(),
}).strict()

export const updateCustomerSchema = z.object({
  name: z.string().trim().min(2).max(200).optional(),
  email: z.string().trim().toLowerCase().email().max(320).optional(),
  status: customerStatusSchema.optional(),
}).strict().refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
})

export const listCustomerQuerySchema = paginationSchema.extend({
  status: customerStatusSchema.optional(),
}).strict()
