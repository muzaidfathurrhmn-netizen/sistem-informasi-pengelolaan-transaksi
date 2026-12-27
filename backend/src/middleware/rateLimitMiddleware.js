import rateLimit from 'express-rate-limit'
import { sendError } from '../utils/response.js'

/**
 * Rate limiter untuk mencegah percobaan login berulang / brute force.
 */
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 20, // batas wajar untuk pengembangan & demo operasional
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return sendError(res, {
      statusCode: 429,
      message: 'Terlalu banyak percobaan login. Silakan coba lagi beberapa saat lagi.',
      errorCode: 'RATE_LIMITED',
      errors: [],
      requestId: req.requestId || null,
    })
  },
})
