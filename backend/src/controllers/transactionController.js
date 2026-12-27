import {
  createTransaction,
  listTransactions,
  getTransactionDetail,
  exportTransactionsCsv,
} from '../services/transactionService.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

export const getTransactions = asyncHandler(async (req, res) => {
  const { items, pagination } = await listTransactions(req.query)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Riwayat transaksi berhasil dimuat.',
    data: items,
    meta: { pagination },
  })
})

export const getTransactionById = asyncHandler(async (req, res) => {
  const detail = await getTransactionDetail(req.params.id)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail transaksi berhasil dimuat.',
    data: detail,
    meta: null,
  })
})

export const exportTransactions = asyncHandler(async (req, res) => {
  const { filename, csvContent } = await exportTransactionsCsv(req.query)

  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
  return res.status(200).send(csvContent)
})

export const postTransaction = asyncHandler(async (req, res) => {
  const headerKey = req.headers['idempotency-key']
  const idempotencyKey =
    typeof headerKey === 'string' && headerKey.trim().length > 0
      ? headerKey.trim()
      : req.body.idempotencyKey

  const { transaction, idempotentReplay } = await createTransaction({
    destinationNumberId: req.body.destinationNumberId,
    productId: req.body.productId,
    qty: req.body.qty,
    note: req.body.note,
    idempotencyKey,
    currentUser: req.user,
  })

  return sendSuccess(res, {
    statusCode: idempotentReplay ? 200 : 201,
    message: idempotentReplay
      ? 'Transaksi dengan Idempotency-Key ini sudah pernah dicatat.'
      : 'Transaksi berhasil dibuat dan masuk antrean validasi.',
    data: transaction,
    meta: { idempotentReplay },
  })
})
