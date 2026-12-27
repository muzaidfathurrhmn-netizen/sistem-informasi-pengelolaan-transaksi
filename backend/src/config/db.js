import mysql from 'mysql2/promise'
import { env } from './env.js'

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  connectionLimit: env.DB_CONNECTION_LIMIT,
  waitForConnections: true,
  queueLimit: 0,
  timezone: '+07:00',
  dateStrings: true,
})

/**
 * Mengecek ketersediaan koneksi MySQL dengan query ringan parameterized.
 * @returns {Promise<boolean>}
 */
export const pingDatabase = async () => {
  const [rows] = await pool.execute('SELECT 1 AS ok')
  return Array.isArray(rows) && rows.length > 0 && Number(rows[0].ok) === 1
}

/**
 * Menjalankan callback di dalam transaksi SQL atomik.
 * Otomatis COMMIT saat sukses, ROLLBACK saat gagal, dan RELEASE di blok finally.
 * @template T
 * @param {(connection: import('mysql2/promise').PoolConnection) => Promise<T>} callback
 * @returns {Promise<T>}
 */
export const withTransaction = async (callback) => {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const result = await callback(connection)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

/**
 * Menutup pool koneksi MySQL secara bersih saat shutdown.
 */
export const closeDatabasePool = async () => {
  await pool.end()
}
