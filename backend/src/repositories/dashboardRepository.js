import { pool } from '../config/db.js'

/**
 * Agregasi metrik KPI transaksi dari tabel `transactions`.
 */
export const getTransactionMetrics = async () => {
  const [rows] = await pool.execute(
    `SELECT
       COUNT(*) AS total_count,
       SUM(CASE WHEN trx_status = 'Berhasil' THEN 1 ELSE 0 END) AS success_count,
       SUM(CASE WHEN trx_status = 'Menunggu' THEN 1 ELSE 0 END) AS pending_count,
       SUM(CASE WHEN trx_status = 'Gagal' THEN 1 ELSE 0 END) AS failed_count,
       COALESCE(SUM(total_amount), 0) AS total_volume
     FROM transactions`
  )
  return rows[0] || null
}

/**
 * Mengambil transaksi terbaru untuk ringkasan dashboard.
 * @param {number} [limit=4]
 */
export const getLatestTransactions = async (limit = 4) => {
  const safeLimit = Math.max(1, Math.min(20, Number.parseInt(limit, 10) || 4))
  const [rows] = await pool.execute(
    `SELECT
       id,
       transaction_at,
       transaction_date,
       customer_name_snapshot,
       phone_masked,
       product_label_snapshot,
       total_amount,
       trx_status,
       operator_name_snapshot
     FROM transactions
     ORDER BY transaction_at DESC, id DESC
     LIMIT ?`,
    [String(safeLimit)]
  )
  return rows
}
