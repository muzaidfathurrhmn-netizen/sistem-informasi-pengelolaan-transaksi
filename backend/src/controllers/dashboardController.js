import { getDashboardSummary } from '../services/dashboardService.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

export const getSummary = asyncHandler(async (_req, res) => {
  const summary = await getDashboardSummary()

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Ringkasan dashboard berhasil dimuat.',
    data: summary,
    meta: null,
  })
})
