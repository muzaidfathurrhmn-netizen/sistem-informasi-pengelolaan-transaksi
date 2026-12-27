import { getPublicConfigsMap } from '../services/configService.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

export const getConfigs = asyncHandler(async (_req, res) => {
  const configs = await getPublicConfigsMap()

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Konfigurasi aplikasi berhasil dimuat.',
    data: configs,
    meta: null,
  })
})
