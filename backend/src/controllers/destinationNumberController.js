import {
  listDestinationNumbers,
  getDestinationDetail,
  createDestinationNumber,
  updateDestinationNumber,
  deleteDestinationNumber,
} from '../services/destinationNumberService.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { sendSuccess } from '../utils/response.js'

export const getDestinationNumbers = asyncHandler(async (req, res) => {
  const { items, pagination } = await listDestinationNumbers(req.query)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar nomor tujuan berhasil dimuat.',
    data: items,
    meta: { pagination },
  })
})

export const getDestinationNumberById = asyncHandler(async (req, res) => {
  const number = await getDestinationDetail(req.params.id)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail nomor tujuan berhasil dimuat.',
    data: number,
    meta: null,
  })
})

export const postDestinationNumber = asyncHandler(async (req, res) => {
  const number = await createDestinationNumber(req.body)

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Nomor tujuan berhasil ditambahkan.',
    data: number,
    meta: null,
  })
})

export const putDestinationNumber = asyncHandler(async (req, res) => {
  const number = await updateDestinationNumber(req.params.id, req.body)

  return sendSuccess(res, {
    statusCode: 200,
    message: `Nomor tujuan ${number.id} berhasil diperbarui.`,
    data: number,
    meta: null,
  })
})

export const removeDestinationNumber = asyncHandler(async (req, res) => {
  const result = await deleteDestinationNumber(req.params.id)

  return sendSuccess(res, {
    statusCode: 200,
    message: `Nomor tujuan ${result.id} berhasil dihapus.`,
    data: result,
    meta: null,
  })
})
