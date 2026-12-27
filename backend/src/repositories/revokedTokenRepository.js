import { pool } from '../config/db.js'

/**
 * Menyimpan token yang sudah dicabut ke database.
 */
export const revokeToken = async (tokenId, expiresAt) => {
    await pool.execute(
        `INSERT IGNORE INTO revoked_tokens (token_id, expires_at)
     VALUES (?, ?)`,
        [tokenId, expiresAt]
    )
}

/**
 * Memeriksa apakah token sudah dicabut.
 */
export const isTokenRevoked = async (tokenId) => {
    const [rows] = await pool.execute(
        `SELECT id
     FROM revoked_tokens
     WHERE token_id = ?
     LIMIT 1`,
        [tokenId]
    )

    return rows.length > 0
}