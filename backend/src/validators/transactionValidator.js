import { z } from 'zod'
import { TRANSACTION_STATUSES } from '../config/constants.js'

const isoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD.')

const validateDateRange = (data, ctx) => {
  if (data.startDate && data.endDate && data.startDate > data.endDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['endDate'],
      message: 'Tanggal akhir tidak boleh lebih kecil dari tanggal awal.',
    })
  }
}

export const transactionIdParamsSchema = z.object({
  id: z.string().trim().min(1, 'ID transaksi wajib diisi.'),
})

export const transactionFilterSchema = z
  .object({
    search: z.string().trim().optional().default(''),
    status: z.enum(TRANSACTION_STATUSES).optional(),
    startDate: isoDateSchema.optional(),
    endDate: isoDateSchema.optional(),
  })
  .superRefine(validateDateRange)

export const transactionListQuerySchema = z
  .object({
    search: z.string().trim().optional().default(''),
    status: z.enum(TRANSACTION_STATUSES).optional(),
    startDate: isoDateSchema.optional(),
    endDate: isoDateSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .superRefine(validateDateRange)

export const createTransactionBodySchema = z.object({
  destinationNumberId: z
    .string({ required_error: 'Nomor tujuan wajib dipilih.' })
    .trim()
    .min(1, 'Nomor tujuan wajib dipilih.'),
  productId: z
    .string({ required_error: 'Produk pulsa wajib dipilih.' })
    .trim()
    .min(1, 'Produk pulsa wajib dipilih.'),
  qty: z.coerce
    .number({ invalid_type_error: 'Jumlah transaksi harus berupa angka.' })
    .int('Jumlah transaksi harus berupa bilangan bulat.')
    .min(1, 'Jumlah transaksi minimal 1.')
    .max(20, 'Jumlah transaksi maksimal 20.'),
  note: z
    .string()
    .trim()
    .max(255, 'Catatan transaksi maksimal 255 karakter.')
    .optional()
    .nullable(),
  idempotencyKey: z
    .string()
    .trim()
    .min(1, 'Idempotency key tidak boleh kosong.')
    .max(100, 'Idempotency key maksimal 100 karakter.')
    .optional(),
})
