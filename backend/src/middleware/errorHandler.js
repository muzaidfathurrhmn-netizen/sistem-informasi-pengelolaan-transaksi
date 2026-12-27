import { env } from '../config/env.js'
import { sendError } from '../utils/response.js'

const MYSQL_ERROR_MAP = {
  ER_DUP_ENTRY: {
    statusCode: 409,
    errorCode: 'DUPLICATE_ENTRY',
    message: 'Data dengan nilai unik tersebut sudah terdaftar.',
  },
  ER_NO_REFERENCED_ROW_2: {
    statusCode: 422,
    errorCode: 'INVALID_REFERENCE',
    message: 'Referensi data terkait tidak ditemukan.',
  },
  ER_ROW_IS_REFERENCED_2: {
    statusCode: 409,
    errorCode: 'RESOURCE_IN_USE',
    message: 'Data tidak dapat dihapus karena masih digunakan oleh transaksi lain.',
  },
  ER_CHECK_CONSTRAINT_VIOLATED: {
    statusCode: 422,
    errorCode: 'CHECK_CONSTRAINT_VIOLATED',
    message: 'Nilai input melanggar batasan aturan data.',
  },
}

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  const requestId = req.requestId || null

  // Error JSON body rusak dari express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, {
      statusCode: 400,
      message: 'Format JSON pada body request tidak valid.',
      errorCode: 'INVALID_JSON',
      errors: [],
      requestId,
    })
  }

  // Error operasional terprediksi (AppError)
  if (err && err.isOperational) {
    return sendError(res, {
      statusCode: err.statusCode || 500,
      message: err.message,
      errorCode: err.errorCode || 'OPERATIONAL_ERROR',
      errors: Array.isArray(err.errors) ? err.errors : [],
      requestId,
    })
  }

  // Mapping kode error MySQL
  if (err && typeof err.code === 'string' && MYSQL_ERROR_MAP[err.code]) {
    const mapped = MYSQL_ERROR_MAP[err.code]
    console.error(`[${requestId}] MySQL Error (${err.code}):`, err.message)
    return sendError(res, {
      statusCode: mapped.statusCode,
      message: mapped.message,
      errorCode: mapped.errorCode,
      errors: [],
      requestId,
    })
  }

  // Error tak terduga: catat detail hanya di server log
  console.error(`[${requestId}] Unhandled Error:`, err)

  const message =
    env.NODE_ENV === 'production'
      ? 'Terjadi kesalahan internal pada server.'
      : err?.message || 'Terjadi kesalahan internal pada server.'

  return sendError(res, {
    statusCode: 500,
    message,
    errorCode: 'INTERNAL_SERVER_ERROR',
    errors: [],
    requestId,
  })
}
