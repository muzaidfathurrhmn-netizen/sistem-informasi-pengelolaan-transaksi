import { pool } from '../config/db.js'

const LOG_SELECT_COLUMNS = `
  id,
  transaction_id,
  validator_user_id,
  validator_label,
  status_before,
  status_after,
  validation_note,
  validated_at
`

export const findValidationLogs = async ({
  transactionId,
  statusAfter,
  page,
  limit,
}) => {
  const clauses = []
  const params = []

  if (transactionId) {
    clauses.push('transaction_id = ?')
    params.push(transactionId)
  }
  if (statusAfter) {
    clauses.push('status_after = ?')
    params.push(statusAfter)
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
  const offset = (page - 1) * limit

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total_items FROM validation_logs ${whereSql}`,
    params
  )
  const totalItems = Number(countRows[0]?.total_items || 0)

  const [rows] = await pool.execute(
    `SELECT ${LOG_SELECT_COLUMNS}
     FROM validation_logs
     ${whereSql}
     ORDER BY validated_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...params, String(limit), String(offset)]
  )

  return { rows, totalItems }
}

export const findValidationLogById = async (id, executor = pool) => {
  const [rows] = await executor.execute(
    `SELECT ${LOG_SELECT_COLUMNS}
     FROM validation_logs
     WHERE id = ?
     LIMIT 1`,
    [id]
  )
  return rows[0] || null
}

export const findLatestValidationLogByTransactionId = async (
  transactionId,
  executor = pool
) => {
  const [rows] = await executor.execute(
    `SELECT ${LOG_SELECT_COLUMNS}
     FROM validation_logs
     WHERE transaction_id = ?
     ORDER BY validated_at DESC, id DESC
     LIMIT 1`,
    [transactionId]
  )
  return rows[0] || null
}

export const getMaxValidationLogNumberForUpdate = async (connection) => {
  const [rows] = await connection.execute(
    `SELECT COALESCE(MAX(CAST(SUBSTRING(id, 5) AS UNSIGNED)), 0) AS max_num
     FROM validation_logs
     FOR UPDATE`
  )
  return Number(rows[0]?.max_num || 0)
}

export const insertValidationLog = async (connection, log) => {
  await connection.execute(
    `INSERT INTO validation_logs
       (id, transaction_id, validator_user_id, validator_label,
        status_before, status_after, validation_note, validated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      log.id,
      log.transactionId,
      log.validatorUserId,
      log.validatorLabel,
      log.statusBefore,
      log.statusAfter,
      log.validationNote,
      log.validatedAt,
    ]
  )
}
