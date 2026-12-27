import {
  listValidationQueue,
  approveTransaction,
  rejectTransaction,
  listValidationLogs,
} from '../services/validationService.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

export const getQueue = asyncHandler(async (req, res) => {
  const { items, pagination } = await listValidationQueue(req.query)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Antrean validasi berhasil dimuat.',
    data: items,
    meta: { pagination },
  })
})

export const postApprove = asyncHandler(async (req, res) => {
  const result = await approveTransaction({
    transactionId: req.params.transactionId,
    note: req.body?.note,
    currentUser: req.user,
  })

  return sendSuccess(res, {
    statusCode: 200,
    message: `Transaksi ${req.params.transactionId} berhasil disetujui.`,
    data: result,
    meta: null,
  })
})

export const postReject = asyncHandler(async (req, res) => {
  const result = await rejectTransaction({
    transactionId: req.params.transactionId,
    reason: req.body.reason,
    note: req.body.note,
    currentUser: req.user,
  })

  return sendSuccess(res, {
    statusCode: 200,
    message: `Transaksi ${req.params.transactionId} ditandai Gagal.`,
    data: result,
    meta: null,
  })
})

export const getLogs = asyncHandler(async (req, res) => {
  const { items, pagination } = await listValidationLogs(req.query)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Log validasi berhasil dimuat.',
    data: items,
    meta: { pagination },
  })
})
