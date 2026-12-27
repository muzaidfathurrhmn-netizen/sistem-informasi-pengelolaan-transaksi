import { withTransaction } from '../config/db.js'
import { AppError } from '../utils/AppError.js'
import {
  formatDateTimeId,
  getNowWibParts,
  getTodayIsoWib,
  maskPhoneNumber,
} from '../utils/formatters.js'
import { generateTransactionId } from '../utils/idGenerator.js'
import { buildCsv } from '../utils/csv.js'
import { findProductById } from '../repositories/productRepository.js'
import { findDestinationById } from '../repositories/destinationNumberRepository.js'
import {
  findTransactions,
  findTransactionsForExport,
  findTransactionById,
  findTransactionByIdempotencyKey,
  insertTransaction,
} from '../repositories/transactionRepository.js'
import { findLatestValidationLogByTransactionId } from '../repositories/validationLogRepository.js'
import { getPublicConfigsMap } from './configService.js'
import { mapValidationLogToDto } from './validationService.js'

export const mapTransactionToDto = (row) => ({
  id: row.id,
  date: formatDateTimeId(row.transaction_at),
  dateIso: row.transaction_date,
  customer: row.customer_name_snapshot,
  phone: row.phone_masked,
  product: row.product_label_snapshot,
  productId: row.product_id,
  destinationNumberId: row.destination_number_id,
  qty: Number(row.qty),
  amount: Number(row.total_amount),
  costPrice: Number(row.total_cost_price),
  margin: Number(row.total_margin),
  status: row.trx_status,
  operator: row.operator_name_snapshot,
  note: row.transaction_note || null,
  rejectionReason: row.rejection_reason || null,
})

const allocateUniqueTransactionId = async (connection, dateParts) => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = generateTransactionId(dateParts)
    const exists = await findTransactionById(candidate, connection)
    if (!exists) return candidate
  }
  throw new AppError(
    'Gagal menghasilkan ID transaksi unik. Silakan coba kembali.',
    500,
    'ID_GENERATION_FAILED'
  )
}

/**
 * Membuat transaksi pulsa baru secara atomik dengan kalkulasi server-side
 * dan perlindungan idempotensi.
 */
export const createTransaction = async ({
  destinationNumberId,
  productId,
  qty,
  note,
  idempotencyKey,
  currentUser,
}) => {
  const cleanKey =
    typeof idempotencyKey === 'string' && idempotencyKey.trim().length > 0
      ? idempotencyKey.trim().slice(0, 100)
      : null

  // Cek konfigurasi operasional min/max qty
  const configs = await getPublicConfigsMap()
  const minQty = Number(configs.min_transaction_qty || 1)
  const maxQty = Number(configs.max_transaction_qty || 20)
  const defaultStatus = configs.default_transaction_status || 'Menunggu'

  if (qty < minQty || qty > maxQty) {
    throw new AppError(
      `Jumlah transaksi harus berada pada rentang ${minQty} hingga ${maxQty}.`,
      422,
      'VALIDATION_ERROR',
      [
        {
          field: 'qty',
          message: `Batas qty adalah ${minQty}-${maxQty}.`,
        },
      ]
    )
  }

  try {
    return await withTransaction(async (connection) => {
      // Idempotency check sebelum insert
      if (cleanKey) {
        const existingByKey = await findTransactionByIdempotencyKey(
          cleanKey,
          connection
        )
        if (existingByKey) {
          return {
            transaction: mapTransactionToDto(existingByKey),
            idempotentReplay: true,
          }
        }
      }

      const destination = await findDestinationById(
        destinationNumberId,
        connection
      )
      if (!destination) {
        throw new AppError(
          `Nomor tujuan ${destinationNumberId} tidak ditemukan.`,
          404,
          'DESTINATION_NOT_FOUND'
        )
      }

      const product = await findProductById(productId, connection)
      if (!product) {
        throw new AppError(
          `Produk pulsa ${productId} tidak ditemukan.`,
          404,
          'PRODUCT_NOT_FOUND'
        )
      }

      if (product.stock_status !== 'Tersedia') {
        throw new AppError(
          'Produk yang dipilih sedang berstatus Nonaktif dan tidak dapat ditransaksikan.',
          422,
          'PRODUCT_INACTIVE',
          [
            {
              field: 'productId',
              message: `Produk ${product.id} berstatus Nonaktif.`,
            },
          ]
        )
      }

      // Seluruh kalkulasi harga, modal, margin, masking dilakukan di server
      const unitNominal = Number(product.nominal_amount)
      const unitCostPrice = Number(product.purchase_price)
      const totalAmount = unitNominal * qty
      const totalCostPrice = unitCostPrice * qty
      const totalMargin = totalAmount - totalCostPrice
      const productLabelSnapshot = `${product.provider_name} ${unitNominal.toLocaleString('id-ID')}`
      const phoneMasked = maskPhoneNumber(destination.phone_number)
      const dateParts = getNowWibParts()
      const newId = await allocateUniqueTransactionId(connection, dateParts)

      await insertTransaction(connection, {
        id: newId,
        idempotencyKey: cleanKey,
        productId: product.id,
        destinationNumberId: destination.id,
        operatorUserId: currentUser.id,
        transactionAt: dateParts.dateTimeSql,
        transactionDate: dateParts.dateIso,
        customerNameSnapshot: destination.customer_name,
        phoneRawSnapshot: destination.phone_number,
        phoneMasked,
        productLabelSnapshot,
        unitNominal,
        unitCostPrice,
        qty,
        totalAmount,
        totalCostPrice,
        totalMargin,
        trxStatus: defaultStatus,
        operatorNameSnapshot: currentUser.name,
        transactionNote: note && note.length > 0 ? note : null,
      })

      const createdRow = await findTransactionById(newId, connection)
      return {
        transaction: mapTransactionToDto(createdRow),
        idempotentReplay: false,
      }
    })
  } catch (error) {
    // Penanganan race condition idempotency_key pada concurrent request
    if (error?.code === 'ER_DUP_ENTRY' && cleanKey) {
      const existingByKey = await findTransactionByIdempotencyKey(cleanKey)
      if (existingByKey) {
        return {
          transaction: mapTransactionToDto(existingByKey),
          idempotentReplay: true,
        }
      }
    }
    throw error
  }
}

export const listTransactions = async (query) => {
  const { page, limit } = query
  const { rows, totalItems } = await findTransactions(query)

  return {
    items: rows.map(mapTransactionToDto),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  }
}

export const getTransactionDetail = async (id) => {
  const row = await findTransactionById(id)
  if (!row) {
    throw new AppError(
      `Transaksi ${id} tidak ditemukan.`,
      404,
      'TRANSACTION_NOT_FOUND'
    )
  }

  const latestLog = await findLatestValidationLogByTransactionId(id)

  return {
    ...mapTransactionToDto(row),
    validationLog: latestLog ? mapValidationLogToDto(latestLog) : null,
  }
}

export const exportTransactionsCsv = async (filters) => {
  const rows = await findTransactionsForExport(filters)

  const headers = [
    'ID Transaksi',
    'Tanggal',
    'Pelanggan',
    'Nomor Tujuan',
    'Produk',
    'Qty',
    'Nominal',
    'Harga Modal',
    'Margin',
    'Status',
    'Operator',
    'Catatan',
    'Alasan Penolakan',
  ]

  const csvRows = rows.map((row) => [
    row.id,
    row.transaction_at,
    row.customer_name_snapshot,
    row.phone_masked,
    row.product_label_snapshot,
    Number(row.qty),
    Number(row.total_amount),
    Number(row.total_cost_price),
    Number(row.total_margin),
    row.trx_status,
    row.operator_name_snapshot,
    row.transaction_note || '',
    row.rejection_reason || '',
  ])

  const filename = `riwayat-transaksi-${getTodayIsoWib()}.csv`
  const csvContent = buildCsv(headers, csvRows)

  return { filename, csvContent }
}
