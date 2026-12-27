import { AppError } from '../utils/AppError.js'

/**
 * RBAC middleware untuk membatasi akses endpoint berdasarkan role pengguna.
 * @param  {...('Admin' | 'Operator')} allowedRoles
 */
export const requireRole = (...allowedRoles) => (req, _res, next) => {
  if (!req.user || !req.user.role) {
    return next(
      new AppError(
        'Autentikasi diperlukan untuk mengakses resource ini.',
        401,
        'UNAUTHORIZED'
      )
    )
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        'Anda tidak memiliki hak akses untuk melakukan tindakan ini.',
        403,
        'FORBIDDEN'
      )
    )
  }

  return next()
}
