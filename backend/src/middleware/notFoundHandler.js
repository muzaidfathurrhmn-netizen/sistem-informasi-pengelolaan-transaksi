import { sendError } from '../utils/response.js'

export const notFoundHandler = (req, res) => {
  return sendError(res, {
    statusCode: 404,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
    errorCode: 'ROUTE_NOT_FOUND',
    errors: [],
    requestId: req.requestId || null,
  })
}
