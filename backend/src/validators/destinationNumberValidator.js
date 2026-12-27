import { z } from 'zod'
import {
  PROVIDERS,
  CUSTOMER_CATEGORIES,
  PHONE_REGEX,
} from '../config/constants.js'

export const destinationIdParamsSchema = z.object({
  id: z.string().trim().min(1, 'ID nomor tujuan wajib diisi.'),
})

export const destinationListQuerySchema = z.object({
  search: z.string().trim().optional().default(''),
  category: z.enum(CUSTOMER_CATEGORIES).optional(),
  provider: z.enum(PROVIDERS).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

export const destinationBodySchema = z.object({
  name: z
    .string({ required_error: 'Nama pelanggan wajib diisi.' })
    .trim()
    .min(3, 'Nama pelanggan minimal 3 karakter.')
    .max(120, 'Nama pelanggan maksimal 120 karakter.'),
  phone: z
    .string({ required_error: 'Nomor tujuan wajib diisi.' })
    .trim()
    .regex(
      PHONE_REGEX,
      'Nomor tujuan harus berawalan 08 dan terdiri dari 10-14 digit angka.'
    ),
  provider: z
    .enum(PROVIDERS, {
      errorMap: () => ({ message: 'Provider operator tidak valid.' }),
    })
    .optional(),
  tag: z.enum(CUSTOMER_CATEGORIES, {
    errorMap: () => ({ message: 'Kategori harus Perusahaan atau Retail.' }),
  }),
})
