/**
 * Mengirim respons sukses sesuai Standard Response Envelope API_SPECH.md:
 * { success: true, message, data, meta }
 */
export const sendSuccess = (
  res,
  { statusCode = 200, message = 'Permintaan berhasil diproses.', data = null, meta = null } = {}
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
  })
}

/**
 * Mengirim respons error sesuai Standard Response Envelope API_SPECH.md:
 * { success: false, message, data: null, meta: { errorCode, errors, requestId } }
 */
export const sendError = (
  res,
  {
    statusCode = 500,
    message = 'Terjadi kesalahan pada server.',
    data = null,
    errorCode = 'INTERNAL_ERROR',
    errors = [],
    requestId = null,
  } = {}
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    data,
    meta: {
      errorCode,
      errors,
      requestId,
    },
  })
}
