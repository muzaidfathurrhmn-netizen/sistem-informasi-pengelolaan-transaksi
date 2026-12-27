import { withTransaction } from '../config/db.js'
import { AppError } from '../utils/AppError.js'
import {
  formatRupiah,
  formatDateId,
  getTodayIsoWib,
} from '../utils/formatters.js'
import { formatSequentialId } from '../utils/idGenerator.js'
import {
  findProducts,
  findProductById,
  findProductByProviderAndNominal,
  getMaxProductNumberForUpdate,
  insertProduct,
  updateProductById,
  deleteProductById,
} from '../repositories/productRepository.js'

const mapProductToDto = (row) => ({
  id: row.id,
  provider: row.provider_name,
  nominal: row.nominal_label,
  nominalAmount: Number(row.nominal_amount),
  price: Number(row.purchase_price),
  stock: row.stock_status,
  updated: formatDateId(row.updated_date),
  updatedDate: row.updated_date,
})

export const listProducts = async (query) => {
  const { page, limit } = query
  const { rows, totalItems } = await findProducts(query)

  return {
    items: rows.map(mapProductToDto),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  }
}

export const getProductDetail = async (id) => {
  const row = await findProductById(id)
  if (!row) {
    throw new AppError(
      `Produk pulsa ${id} tidak ditemukan.`,
      404,
      'PRODUCT_NOT_FOUND'
    )
  }
  return mapProductToDto(row)
}

export const createProduct = async ({ provider, nominalAmount, price, stock }) => {
  const nominalLabel = formatRupiah(nominalAmount)
  const updatedDate = getTodayIsoWib()

  const createdRow = await withTransaction(async (connection) => {
    const duplicate = await findProductByProviderAndNominal(
      provider,
      nominalAmount,
      null,
      connection
    )
    if (duplicate) {
      throw new AppError(
        `Produk ${provider} ${nominalLabel} sudah terdaftar (${duplicate.id}).`,
        409,
        'DUPLICATE_PRODUCT',
        [
          {
            field: 'nominalAmount',
            message: 'Kombinasi provider dan nominal harus unik.',
          },
        ]
      )
    }

    const maxNum = await getMaxProductNumberForUpdate(connection)
    const newId = formatSequentialId('PLS', maxNum, 3)

    await insertProduct(connection, {
      id: newId,
      providerName: provider,
      nominalLabel,
      nominalAmount,
      purchasePrice: price,
      stockStatus: stock,
      updatedDate,
    })

    return findProductById(newId, connection)
  })

  return mapProductToDto(createdRow)
}

export const updateProduct = async (
  id,
  { provider, nominalAmount, price, stock }
) => {
  const existing = await findProductById(id)
  if (!existing) {
    throw new AppError(
      `Produk pulsa ${id} tidak ditemukan.`,
      404,
      'PRODUCT_NOT_FOUND'
    )
  }

  const nominalLabel = formatRupiah(nominalAmount)
  const duplicate = await findProductByProviderAndNominal(
    provider,
    nominalAmount,
    id
  )
  if (duplicate) {
    throw new AppError(
      `Produk ${provider} ${nominalLabel} sudah terdaftar (${duplicate.id}).`,
      409,
      'DUPLICATE_PRODUCT',
      [
        {
          field: 'nominalAmount',
          message: 'Kombinasi provider dan nominal harus unik.',
        },
      ]
    )
  }

  const updatedDate = getTodayIsoWib()
  await updateProductById(id, {
    providerName: provider,
    nominalLabel,
    nominalAmount,
    purchasePrice: price,
    stockStatus: stock,
    updatedDate,
  })

  const updatedRow = await findProductById(id)
  return mapProductToDto(updatedRow)
}

export const deleteProduct = async (id) => {
  const affectedRows = await deleteProductById(id)
  if (affectedRows === 0) {
    throw new AppError(
      `Produk pulsa ${id} tidak ditemukan.`,
      404,
      'PRODUCT_NOT_FOUND'
    )
  }
  return { id }
}
