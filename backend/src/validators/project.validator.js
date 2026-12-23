import { z } from 'zod'
import { paginationSchema, projectStatusSchema } from './common.validator.js'

const projectFields = {
  name: z.string().trim().min(2).max(200),
  customerId: z.string().min(1),
  status: projectStatusSchema,
  progress: z.number().int().min(0).max(100),
  dueDate: z.string().date().nullable(),
}

export const createProjectSchema = z.object({
  name: projectFields.name,
  customerId: projectFields.customerId,
  status: projectFields.status.default('planned'),
  progress: projectFields.progress.default(0),
  dueDate: projectFields.dueDate.optional(),
}).strict()

export const updateProjectSchema = z.object({
  name: projectFields.name.optional(),
  customerId: projectFields.customerId.optional(),
  status: projectFields.status.optional(),
  progress: projectFields.progress.optional(),
  dueDate: projectFields.dueDate.optional(),
}).strict().refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided',
})

export const listProjectQuerySchema = paginationSchema.extend({
  status: projectStatusSchema.optional(),
  customerId: z.string().min(1).optional(),
}).strict()
