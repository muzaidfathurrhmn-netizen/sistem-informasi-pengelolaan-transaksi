import {
  loginUser,
  getAuthenticatedProfile,
} from '../services/authService.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login berhasil.',
    data: result,
    meta: null,
  })
})

export const me = asyncHandler(async (req, res) => {
  const profile = await getAuthenticatedProfile(req.user.id)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profil pengguna berhasil dimuat.',
    data: profile,
    meta: null,
  })
})

export const logout = asyncHandler(async (req, res) => {
  const { revokeToken } = await import(
    '../repositories/revokedTokenRepository.js'
  )

  await revokeToken(req.tokenId, req.tokenExpiresAt)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logout berhasil. Token sudah dicabut.',
    data: null,
    meta: null,
  })
})
