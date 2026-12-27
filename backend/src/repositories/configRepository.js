import { pool } from '../config/db.js'

/**
 * Mengambil seluruh konfigurasi operasional publik (is_public = 1).
 */
export const findPublicConfigs = async () => {
  const [rows] = await pool.execute(
    `SELECT config_key, config_value, value_type
     FROM app_configs
     WHERE is_public = 1
     ORDER BY config_key ASC`
  )
  return rows
}
