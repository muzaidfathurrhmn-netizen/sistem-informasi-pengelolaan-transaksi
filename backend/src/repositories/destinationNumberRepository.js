import { pool } from '../config/db.js'

const buildDestinationFilters = ({ search, category, provider }) => {
  const clauses = []
  const params = []

  if (search) {
    clauses.push(
      '(id LIKE ? OR customer_name LIKE ? OR phone_number LIKE ? OR provider_name LIKE ?)'
    )
    const pattern = `%${search}%`
    params.push(pattern, pattern, pattern, pattern)
  }
  if (category) {
    clauses.push('category_tag = ?')
    params.push(category)
  }
  if (provider) {
    clauses.push('provider_name = ?')
    params.push(provider)
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  }
}

export const findDestinationNumbers = async ({
  search,
  category,
  provider,
  page,
  limit,
}) => {
  const { whereSql, params } = buildDestinationFilters({
    search,
    category,
    provider,
  })
  const offset = (page - 1) * limit

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total_items FROM destination_numbers ${whereSql}`,
    params
  )
  const totalItems = Number(countRows[0]?.total_items || 0)

  const [rows] = await pool.execute(
    `SELECT
       id,
       customer_name,
       phone_number,
       provider_name,
       category_tag
     FROM destination_numbers
     ${whereSql}
     ORDER BY id ASC
     LIMIT ? OFFSET ?`,
    [...params, String(limit), String(offset)]
  )

  return { rows, totalItems }
}

export const findDestinationById = async (id, executor = pool) => {
  const [rows] = await executor.execute(
    `SELECT
       id,
       customer_name,
       phone_number,
       provider_name,
       category_tag
     FROM destination_numbers
     WHERE id = ?
     LIMIT 1`,
    [id]
  )
  return rows[0] || null
}

export const findDestinationByPhone = async (
  phone,
  excludeId = null,
  executor = pool
) => {
  if (excludeId) {
    const [rows] = await executor.execute(
      `SELECT id, customer_name
       FROM destination_numbers
       WHERE phone_number = ? AND id <> ?
       LIMIT 1`,
      [phone, excludeId]
    )
    return rows[0] || null
  }

  const [rows] = await executor.execute(
    `SELECT id, customer_name
     FROM destination_numbers
     WHERE phone_number = ?
     LIMIT 1`,
    [phone]
  )
  return rows[0] || null
}

export const getMaxDestinationNumberForUpdate = async (connection) => {
  const [rows] = await connection.execute(
    `SELECT COALESCE(MAX(CAST(SUBSTRING(id, 5) AS UNSIGNED)), 0) AS max_num
     FROM destination_numbers
     FOR UPDATE`
  )
  return Number(rows[0]?.max_num || 0)
}

export const insertDestinationNumber = async (connection, payload) => {
  await connection.execute(
    `INSERT INTO destination_numbers
       (id, customer_name, phone_number, provider_name, category_tag)
     VALUES (?, ?, ?, ?, ?)`,
    [
      payload.id,
      payload.customerName,
      payload.phoneNumber,
      payload.providerName,
      payload.categoryTag,
    ]
  )
}

export const updateDestinationNumberById = async (id, payload) => {
  const [result] = await pool.execute(
    `UPDATE destination_numbers
     SET customer_name = ?,
         phone_number = ?,
         provider_name = ?,
         category_tag = ?
     WHERE id = ?`,
    [
      payload.customerName,
      payload.phoneNumber,
      payload.providerName,
      payload.categoryTag,
      id,
    ]
  )
  return result.affectedRows
}

export const deleteDestinationNumberById = async (id) => {
  const [result] = await pool.execute(
    'DELETE FROM destination_numbers WHERE id = ?',
    [id]
  )
  return result.affectedRows
}
