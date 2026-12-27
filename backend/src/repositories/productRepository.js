import { pool } from '../config/db.js'

const buildProductFilters = ({ search, provider, stock }) => {
  const clauses = []
  const params = []

  if (search) {
    clauses.push('(id LIKE ? OR provider_name LIKE ? OR nominal_label LIKE ?)')
    const pattern = `%${search}%`
    params.push(pattern, pattern, pattern)
  }
  if (provider) {
    clauses.push('provider_name = ?')
    params.push(provider)
  }
  if (stock) {
    clauses.push('stock_status = ?')
    params.push(stock)
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  }
}

export const findProducts = async ({ search, provider, stock, page, limit }) => {
  const { whereSql, params } = buildProductFilters({ search, provider, stock })
  const offset = (page - 1) * limit

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total_items FROM pulsa_products ${whereSql}`,
    params
  )
  const totalItems = Number(countRows[0]?.total_items || 0)

  const [rows] = await pool.execute(
    `SELECT
       id,
       provider_name,
       nominal_label,
       nominal_amount,
       purchase_price,
       stock_status,
       updated_date
     FROM pulsa_products
     ${whereSql}
     ORDER BY id ASC
     LIMIT ? OFFSET ?`,
    [...params, String(limit), String(offset)]
  )

  return { rows, totalItems }
}

export const findProductById = async (id, executor = pool) => {
  const [rows] = await executor.execute(
    `SELECT
       id,
       provider_name,
       nominal_label,
       nominal_amount,
       purchase_price,
       stock_status,
       updated_date
     FROM pulsa_products
     WHERE id = ?
     LIMIT 1`,
    [id]
  )
  return rows[0] || null
}

export const findProductByProviderAndNominal = async (
  provider,
  nominalAmount,
  excludeId = null,
  executor = pool
) => {
  if (excludeId) {
    const [rows] = await executor.execute(
      `SELECT id
       FROM pulsa_products
       WHERE provider_name = ? AND nominal_amount = ? AND id <> ?
       LIMIT 1`,
      [provider, nominalAmount, excludeId]
    )
    return rows[0] || null
  }

  const [rows] = await executor.execute(
    `SELECT id
     FROM pulsa_products
     WHERE provider_name = ? AND nominal_amount = ?
     LIMIT 1`,
    [provider, nominalAmount]
  )
  return rows[0] || null
}

export const getMaxProductNumberForUpdate = async (connection) => {
  const [rows] = await connection.execute(
    `SELECT COALESCE(MAX(CAST(SUBSTRING(id, 5) AS UNSIGNED)), 0) AS max_num
     FROM pulsa_products
     FOR UPDATE`
  )
  return Number(rows[0]?.max_num || 0)
}

export const insertProduct = async (connection, product) => {
  await connection.execute(
    `INSERT INTO pulsa_products
       (id, provider_name, nominal_label, nominal_amount, purchase_price, stock_status, updated_date)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      product.id,
      product.providerName,
      product.nominalLabel,
      product.nominalAmount,
      product.purchasePrice,
      product.stockStatus,
      product.updatedDate,
    ]
  )
}

export const updateProductById = async (id, product) => {
  const [result] = await pool.execute(
    `UPDATE pulsa_products
     SET provider_name = ?,
         nominal_label = ?,
         nominal_amount = ?,
         purchase_price = ?,
         stock_status = ?,
         updated_date = ?
     WHERE id = ?`,
    [
      product.providerName,
      product.nominalLabel,
      product.nominalAmount,
      product.purchasePrice,
      product.stockStatus,
      product.updatedDate,
      id,
    ]
  )
  return result.affectedRows
}

export const deleteProductById = async (id) => {
  const [result] = await pool.execute(
    'DELETE FROM pulsa_products WHERE id = ?',
    [id]
  )
  return result.affectedRows
}
