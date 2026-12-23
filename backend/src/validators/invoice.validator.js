import { z } from 'zod'
import { invoiceStatusSchema, paginationSchema } from './common.validator.js'

const amountSchema = z.number().int().positive().max(2_147_483_647)
const optionalDate = z.string().date().nullable()

export const createInvoiceSchema = z.object({
  customerId: z.string().min(1),
  amount: amountSchema,
  status: invoiceStatusSchema.default('pending'),
  dueDate: optionalDate.optional(),
  paidAt: optionalDate.optional(),
}).strict().refine((data) => data.status === 'paid'
  ? data.paidAt !== null
  : data.paidAt == null, {
  message: 'paidAt must only be set on a paid invoice',
  path: ['paidAt'],
})

export const updateInvoiceSchema = z.object({
  customerId: z.string().min(1).optional(),
  amount: amountSchema.optional(),
  status: invoiceStatusSchema.optional(),
  dueDate: optionalDate.optional(),
  paidAt: optionalDate.optional(),
}).strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  })
  .refine((data) => data.status === 'paid'
    ? data.paidAt !== null
    : data.paidAt == null, {
    message: 'paidAt must only be set on a paid invoice',
    path: ['paidAt'],
  })
  .refine((data) => data.paidAt === undefined || data.status !== undefined, {
    message: 'status is required when changing paidAt',
    path: ['status'],
  })

export const listInvoiceQuerySchema = paginationSchema.extend({
  status: invoiceStatusSchema.optional(),
  customerId: z.string().min(1).optional(),
  // Invoice search matches the related customer's name or email.
}).strict()
