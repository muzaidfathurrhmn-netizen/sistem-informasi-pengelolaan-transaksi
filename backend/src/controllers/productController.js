import {
  listProducts,
  getProductDetail,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../services/productService.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

export const getProducts = asyncHandler(async (req, res) => {
  const { items, pagination } = await listProducts(req.query)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar produk pulsa berhasil dimuat.',
    data: items,
    meta: { pagination },
  })
})

export const getProductById = asyncHandler(async (req, res) => {
  const product = await getProductDetail(req.params.id)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail produk pulsa berhasil dimuat.',
    data: product,
    meta: null,
  })
})

export const postProduct = asyncHandler(async (req, res) => {
  const product = await createProduct(req.body)

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Produk pulsa berhasil ditambahkan.',
    data: product,
    meta: null,
  })
})

export const putProduct = asyncHandler(async (req, res) => {
  const product = await updateProduct(req.params.id, req.body)

  return sendSuccess(res, {
    statusCode: 200,
    message: `Produk pulsa ${product.id} berhasil diperbarui.`,
    data: product,
    meta: null,
  })
})

export const removeProduct = asyncHandler(async (req, res) => {
  const result = await deleteProduct(req.params.id)

  return sendSuccess(res, {
    statusCode: 200,
    message: `Produk pulsa ${result.id} berhasil dihapus.`,
    data: result,
    meta: null,
  })
})
