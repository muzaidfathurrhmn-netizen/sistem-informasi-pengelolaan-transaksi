import { z } from 'zod'

export const transactionIdParamsSchema = z.object({
  transactionId: z.string().trim().min(1, 'ID transaksi wajib diisi.'),
})

export const queueListQuerySchema = z.object({
  search: z.string().trim().optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

export const approveBodySchema = z
  .object({
    note: z
      .string()
      .trim()
      .max(255, 'Catatan persetujuan maksimal 255 karakter.')
      .optional(),
  })
  .optional()
  .default({})

export const rejectBodySchema = z.object({
  reason: z
    .string({ required_error: 'Alasan penolakan wajib diisi.' })
    .trim()
    .min(5, 'Alasan penolakan minimal 5 karakter.')
    .max(200, 'Alasan penolakan maksimal 200 karakter.'),
  note: z
    .string()
    .trim()
    .max(200, 'Catatan tambahan maksimal 200 karakter.')
    .optional(),
})

export const validationLogQuerySchema = z.object({
  transactionId: z.string().trim().optional(),
  statusAfter: z.enum(['Berhasil', 'Gagal']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})
