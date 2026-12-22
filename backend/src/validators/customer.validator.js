import { z } from 'zod'

export const createCustomerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  status: z.enum(['active', 'inactive']).default('active'),
})
