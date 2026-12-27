import { z } from 'zod'
import { PROVIDERS, STOCK_STATUSES } from '../config/constants.js'

const positiveIntSchema = (label) =>
  z.coerce
    .number({ invalid_type_error: `${label} harus berupa angka.` })
    .int(`${label} harus berupa bilangan bulat.`)
    .positive(`${label} harus lebih besar dari 0.`)

export const productIdParamsSchema = z.object({
  id: z.string().trim().min(1, 'ID produk wajib diisi.'),
})

export const productListQuerySchema = z.object({
  search: z.string().trim().optional().default(''),
  provider: z.enum(PROVIDERS).optional(),
  stock: z.enum(STOCK_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

export const productBodySchema = z.object({
  provider: z.enum(PROVIDERS, {
    errorMap: () => ({ message: 'Provider pulsa tidak valid.' }),
  }),
  nominalAmount: positiveIntSchema('Nominal pulsa'),
  price: positiveIntSchema('Harga beli distributor'),
  stock: z.enum(STOCK_STATUSES, {
    errorMap: () => ({ message: 'Status ketersediaan harus Tersedia atau Nonaktif.' }),
  }),
})
