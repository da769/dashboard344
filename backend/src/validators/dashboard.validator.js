import { z } from 'zod'
import { paginationSchema } from './common.validator.js'

const dateSchema = z.string().date()

export const dashboardQuerySchema = z.object({
  from: dateSchema.optional(),
  to: dateSchema.optional(),
}).strict().refine((query) => !query.from || !query.to || query.from <= query.to, {
  message: 'from must be on or before to',
  path: ['from'],
})

export const activityQuerySchema = paginationSchema.extend({
  from: dateSchema.optional(),
  to: dateSchema.optional(),
}).strict().refine((query) => !query.from || !query.to || query.from <= query.to, {
  message: 'from must be on or before to',
  path: ['from'],
})
