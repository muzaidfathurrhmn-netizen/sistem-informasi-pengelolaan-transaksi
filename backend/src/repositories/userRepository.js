import { pool } from '../config/db.js'

const USER_SELECT_PUBLIC = `
  id,
  full_name,
  email,
  user_role,
  account_status,
  last_login_at
`

/**
 * Mencari user berdasarkan email (menyertakan password_hash khusus untuk proses login).
 * @param {string} email
 */
export const findByEmail = async (email) => {
  const [rows] = await pool.execute(
    `SELECT ${USER_SELECT_PUBLIC}, password_hash
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [email]
  )
  return rows[0] || null
}

/**
 * Mencari user berdasarkan ID tanpa mengembalikan password_hash.
 * @param {string} id
 */
export const findById = async (id) => {
  const [rows] = await pool.execute(
    `SELECT ${USER_SELECT_PUBLIC}
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id]
  )
  return rows[0] || null
}

/**
 * Memperbarui waktu login terakhir user.
 * @param {string} id
 */
export const updateLastLogin = async (id) => {
  await pool.execute(
    'UPDATE users SET last_login_at = NOW() WHERE id = ?',
    [id]
  )
}

/**
 * Memperbarui password_hash user (dipakai oleh script seedUsers.js).
 * @param {string} id
 * @param {string} passwordHash
 */
export const updatePasswordHash = async (id, passwordHash) => {
  const [result] = await pool.execute(
    'UPDATE users SET password_hash = ? WHERE id = ?',
    [passwordHash, id]
  )
  return result.affectedRows
}
