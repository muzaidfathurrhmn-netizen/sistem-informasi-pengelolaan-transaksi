import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'
import {
  findByEmail,
  findById,
  updateLastLogin,
} from '../repositories/userRepository.js'

const mapUserToDto = (row) => ({
  id: row.id,
  name: row.full_name,
  email: row.email,
  role: row.user_role,
  status: row.account_status,
})

const isBcryptHash = (value) =>
  typeof value === 'string' && /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value)

/**
 * Autentikasi email & password, lalu terbitkan JWT access token.
 * @param {{ email: string, password: string }} credentials
 */
export const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase()
  const user = await findByEmail(normalizedEmail)

  if (!user || user.account_status !== 'Aktif') {
    throw new AppError(
      'Email atau kata sandi tidak valid.',
      401,
      'INVALID_CREDENTIALS'
    )
  }

  if (!isBcryptHash(user.password_hash)) {
    throw new AppError(
      'Hash kata sandi akun belum diinisialisasi. Jalankan script seed:users terlebih dahulu.',
      500,
      'PASSWORD_HASH_NOT_INITIALIZED'
    )
  }

  const isPasswordMatch = await bcrypt.compare(password, user.password_hash)
  if (!isPasswordMatch) {
    throw new AppError(
      'Email atau kata sandi tidak valid.',
      401,
      'INVALID_CREDENTIALS'
    )
  }

  await updateLastLogin(user.id)

  const payload = {
    sub: user.id,
    email: user.email,
    name: user.full_name,
    role: user.user_role,
  }

  const token = jwt.sign(
    {
      ...payload,
      jti: randomUUID(),
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
    }
  )

  return {
    token,
    tokenType: 'Bearer',
    expiresIn: env.JWT_EXPIRES_IN,
    user: mapUserToDto(user),
  }
}

/**
 * Mengambil profil terbaru pengguna aktif dari database.
 * @param {string} userId
 */
export const getAuthenticatedProfile = async (userId) => {
  const user = await findById(userId)

  if (!user || user.account_status !== 'Aktif') {
    throw new AppError(
      'Akun tidak ditemukan atau sudah tidak aktif.',
      401,
      'UNAUTHORIZED'
    )
  }

  return mapUserToDto(user)
}
