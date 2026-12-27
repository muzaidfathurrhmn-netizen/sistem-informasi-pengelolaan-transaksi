import { withTransaction } from '../config/db.js'
import { AppError } from '../utils/AppError.js'
import { formatDateTimeId, getNowWibParts } from '../utils/formatters.js'
import { formatSequentialId } from '../utils/idGenerator.js'
import {
  findPendingTransactions,
  findTransactionByIdForUpdate,
  updateTransactionStatus,
} from '../repositories/transactionRepository.js'
import {
  findValidationLogs,
  findValidationLogById,
  getMaxValidationLogNumberForUpdate,
  insertValidationLog,
} from '../repositories/validationLogRepository.js'

export const mapValidationLogToDto = (row) => ({
  id: row.id,
  transaksi_id: row.transaction_id,
  validator_id: row.validator_label,
  status_sebelum: row.status_before,
  status_sesudah: row.status_after,
  catatan: row.validation_note || null,
  validated_at: formatDateTimeId(row.validated_at),
})

const mapQueueItemToDto = (row) => ({
  id: row.id,
  date: formatDateTimeId(row.transaction_at),
  dateIso: row.transaction_date,
  customer: row.customer_name_snapshot,
  phone: row.phone_masked,
  product: row.product_label_snapshot,
  qty: Number(row.qty),
  amount: Number(row.total_amount),
  status: row.trx_status,
  operator: row.operator_name_snapshot,
  note: row.transaction_note || null,
})

const executeStatusValidation = async ({
  transactionId,
  nextStatus,
  rejectionReason,
  validationNote,
  currentUser,
}) => {
  const { dateTimeSql } = getNowWibParts()
  const validatorLabel = `${currentUser.name} (${currentUser.role})`

  return withTransaction(async (connection) => {
    const trx = await findTransactionByIdForUpdate(transactionId, connection)
    if (!trx) {
      throw new AppError(
        `Transaksi ${transactionId} tidak ditemukan.`,
        404,
        'TRANSACTION_NOT_FOUND'
      )
    }

    if (trx.trx_status !== 'Menunggu') {
      throw new AppError(
        `Transaksi ${transactionId} sudah berstatus ${trx.trx_status} dan tidak dapat divalidasi ulang.`,
        409,
        'INVALID_STATUS_TRANSITION'
      )
    }

    await updateTransactionStatus(connection, {
      id: transactionId,
      status: nextStatus,
      rejectionReason,
    })

    const maxLogNum = await getMaxValidationLogNumberForUpdate(connection)
    const logId = formatSequentialId('LOG', maxLogNum, 3)

    await insertValidationLog(connection, {
      id: logId,
      transactionId,
      validatorUserId: currentUser.id,
      validatorLabel,
      statusBefore: trx.trx_status,
      statusAfter: nextStatus,
      validationNote,
      validatedAt: dateTimeSql,
    })

    const createdLog = await findValidationLogById(logId, connection)

    return {
      transaction: {
        id: transactionId,
        status: nextStatus,
        rejectionReason,
      },
      validationLog: mapValidationLogToDto(createdLog),
    }
  })
}

export const listValidationQueue = async (query) => {
  const { page, limit } = query
  const { rows, totalItems } = await findPendingTransactions(query)

  return {
    items: rows.map(mapQueueItemToDto),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  }
}

export const approveTransaction = async ({ transactionId, note, currentUser }) => {
  const validationNote =
    note && note.length > 0
      ? note
      : 'Transaksi pulsa telah diverifikasi dan disetujui.'

  return executeStatusValidation({
    transactionId,
    nextStatus: 'Berhasil',
    rejectionReason: null,
    validationNote,
    currentUser,
  })
}

export const rejectTransaction = async ({
  transactionId,
  reason,
  note,
  currentUser,
}) => {
  const combinedReason =
    note && note.length > 0 ? `${reason} — ${note}` : reason
  const finalReason = combinedReason.slice(0, 255)

  return executeStatusValidation({
    transactionId,
    nextStatus: 'Gagal',
    rejectionReason: finalReason,
    validationNote: finalReason,
    currentUser,
  })
}

export const listValidationLogs = async (query) => {
  const { page, limit } = query
  const { rows, totalItems } = await findValidationLogs(query)

  return {
    items: rows.map(mapValidationLogToDto),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  }
}
