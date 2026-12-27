import { pool } from '../config/db.js'

const TRANSACTION_SELECT_COLUMNS = `
  id,
  idempotency_key,
  product_id,
  destination_number_id,
  operator_user_id,
  transaction_at,
  transaction_date,
  customer_name_snapshot,
  phone_raw_snapshot,
  phone_masked,
  product_label_snapshot,
  unit_nominal,
  unit_cost_price,
  qty,
  total_amount,
  total_cost_price,
  total_margin,
  trx_status,
  operator_name_snapshot,
  transaction_note,
  rejection_reason
`

export const findTransactionById = async (id, executor = pool) => {
  const [rows] = await executor.execute(
    `SELECT ${TRANSACTION_SELECT_COLUMNS}
     FROM transactions
     WHERE id = ?
     LIMIT 1`,
    [id]
  )
  return rows[0] || null
}

export const findTransactionByIdempotencyKey = async (
  idempotencyKey,
  executor = pool
) => {
  const [rows] = await executor.execute(
    `SELECT ${TRANSACTION_SELECT_COLUMNS}
     FROM transactions
     WHERE idempotency_key = ?
     LIMIT 1`,
    [idempotencyKey]
  )
  return rows[0] || null
}

export const insertTransaction = async (connection, trx) => {
  await connection.execute(
    `INSERT INTO transactions
       (id, idempotency_key, product_id, destination_number_id, operator_user_id,
        transaction_at, transaction_date, customer_name_snapshot, phone_raw_snapshot,
        phone_masked, product_label_snapshot, unit_nominal, unit_cost_price,
        qty, total_amount, total_cost_price, total_margin, trx_status,
        operator_name_snapshot, transaction_note, rejection_reason)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      trx.id,
      trx.idempotencyKey,
      trx.productId,
      trx.destinationNumberId,
      trx.operatorUserId,
      trx.transactionAt,
      trx.transactionDate,
      trx.customerNameSnapshot,
      trx.phoneRawSnapshot,
      trx.phoneMasked,
      trx.productLabelSnapshot,
      trx.unitNominal,
      trx.unitCostPrice,
      trx.qty,
      trx.totalAmount,
      trx.totalCostPrice,
      trx.totalMargin,
      trx.trxStatus,
      trx.operatorNameSnapshot,
      trx.transactionNote,
      null,
    ]
  )
}

export const findTransactionByIdForUpdate = async (id, connection) => {
  const [rows] = await connection.execute(
    `SELECT ${TRANSACTION_SELECT_COLUMNS}
     FROM transactions
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
    [id]
  )
  return rows[0] || null
}

export const updateTransactionStatus = async (
  connection,
  { id, status, rejectionReason = null }
) => {
  const [result] = await connection.execute(
    `UPDATE transactions
     SET trx_status = ?,
         rejection_reason = ?
     WHERE id = ?`,
    [status, rejectionReason, id]
  )
  return result.affectedRows
}

export const findPendingTransactions = async ({ search, page, limit }) => {
  const clauses = ["trx_status = 'Menunggu'"]
  const params = []

  if (search) {
    clauses.push(
      '(id LIKE ? OR customer_name_snapshot LIKE ? OR phone_masked LIKE ? OR phone_raw_snapshot LIKE ? OR product_label_snapshot LIKE ?)'
    )
    const pattern = `%${search}%`
    params.push(pattern, pattern, pattern, pattern, pattern)
  }

  const whereSql = `WHERE ${clauses.join(' AND ')}`
  const offset = (page - 1) * limit

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total_items FROM transactions ${whereSql}`,
    params
  )
  const totalItems = Number(countRows[0]?.total_items || 0)

  const [rows] = await pool.execute(
    `SELECT ${TRANSACTION_SELECT_COLUMNS}
     FROM transactions
     ${whereSql}
     ORDER BY transaction_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...params, String(limit), String(offset)]
  )

  return { rows, totalItems }
}

const buildTransactionHistoryFilters = ({ search, status, startDate, endDate }) => {
  const clauses = []
  const params = []

  if (search) {
    clauses.push(
      '(id LIKE ? OR customer_name_snapshot LIKE ? OR phone_masked LIKE ? OR phone_raw_snapshot LIKE ? OR product_label_snapshot LIKE ? OR operator_name_snapshot LIKE ?)'
    )
    const pattern = `%${search}%`
    params.push(pattern, pattern, pattern, pattern, pattern, pattern)
  }
  if (status) {
    clauses.push('trx_status = ?')
    params.push(status)
  }
  if (startDate) {
    clauses.push('transaction_date >= ?')
    params.push(startDate)
  }
  if (endDate) {
    clauses.push('transaction_date <= ?')
    params.push(endDate)
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  }
}

export const findTransactions = async ({
  search,
  status,
  startDate,
  endDate,
  page,
  limit,
}) => {
  const { whereSql, params } = buildTransactionHistoryFilters({
    search,
    status,
    startDate,
    endDate,
  })
  const offset = (page - 1) * limit

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total_items FROM transactions ${whereSql}`,
    params
  )
  const totalItems = Number(countRows[0]?.total_items || 0)

  const [rows] = await pool.execute(
    `SELECT ${TRANSACTION_SELECT_COLUMNS}
     FROM transactions
     ${whereSql}
     ORDER BY transaction_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...params, String(limit), String(offset)]
  )

  return { rows, totalItems }
}

export const findTransactionsForExport = async (
  { search, status, startDate, endDate },
  maxRows = 10000
) => {
  const { whereSql, params } = buildTransactionHistoryFilters({
    search,
    status,
    startDate,
    endDate,
  })

  const [rows] = await pool.execute(
    `SELECT ${TRANSACTION_SELECT_COLUMNS}
     FROM transactions
     ${whereSql}
     ORDER BY transaction_at DESC, id DESC
     LIMIT ?`,
    [...params, String(maxRows)]
  )

  return rows
}
