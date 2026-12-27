import { getHealthStatus } from '../services/healthService.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess, sendError } from '../utils/response.js'

export const healthCheck = asyncHandler(async (req, res) => {
  const { isHealthy, payload } = await getHealthStatus()

  if (!isHealthy) {
    return sendError(res, {
      statusCode: 503,
      message: 'Koneksi database MySQL tidak tersedia.',
      data: payload,
      errorCode: 'DB_UNAVAILABLE',
      errors: [],
      requestId: req.requestId || null,
    })
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Layanan backend berjalan normal.',
    data: payload,
    meta: null,
  })
})
