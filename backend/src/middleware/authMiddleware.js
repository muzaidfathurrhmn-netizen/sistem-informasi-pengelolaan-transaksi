import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { isTokenRevoked } from '../repositories/revokedTokenRepository.js'

export const authMiddleware = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError(
      'Token autentikasi tidak ditemukan. Silakan login terlebih dahulu.',
      401,
      'UNAUTHORIZED'
    )
  }

  const token = authHeader.slice(7).trim()

  if (!token) {
    throw new AppError(
      'Token autentikasi tidak valid.',
      401,
      'INVALID_TOKEN'
    )
  }

  let decoded

  try {
    decoded = jwt.verify(token, env.JWT_SECRET)
  } catch (error) {
    const isExpired = error?.name === 'TokenExpiredError'

    throw new AppError(
      isExpired
        ? 'Sesi login telah berakhir. Silakan login kembali.'
        : 'Token autentikasi tidak valid.',
      401,
      isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN'
    )
  }

  if (!decoded.jti) {
    throw new AppError(
      'Token tidak memiliki identitas sesi yang valid. Silakan login kembali.',
      401,
      'INVALID_TOKEN'
    )
  }

  const revoked = await isTokenRevoked(decoded.jti)

  if (revoked) {
    throw new AppError(
      'Sesi sudah berakhir. Silakan login kembali.',
      401,
      'TOKEN_REVOKED'
    )
  }

  req.user = {
    id: decoded.sub,
    email: decoded.email,
    name: decoded.name,
    role: decoded.role,
  }

  req.tokenId = decoded.jti
  req.tokenExpiresAt = new Date(decoded.exp * 1000)

  return next()
})