import { withTransaction } from '../config/db.js'
import { AppError } from '../utils/AppError.js'
import { detectProviderFromPhone } from '../utils/providerDetector.js'
import { formatSequentialId } from '../utils/idGenerator.js'
import {
  findDestinationNumbers,
  findDestinationById,
  findDestinationByPhone,
  getMaxDestinationNumberForUpdate,
  insertDestinationNumber,
  updateDestinationNumberById,
  deleteDestinationNumberById,
} from '../repositories/destinationNumberRepository.js'

const mapDestinationToDto = (row) => ({
  id: row.id,
  name: row.customer_name,
  phone: row.phone_number,
  provider: row.provider_name,
  tag: row.category_tag,
})

const resolveProvider = (phone, provided) => {
  if (provided) return provided
  const detected = detectProviderFromPhone(phone)
  if (!detected) {
    throw new AppError(
      'Provider operator tidak dapat dideteksi otomatis dari prefix nomor. Silakan pilih provider secara manual.',
      422,
      'VALIDATION_ERROR',
      [{ field: 'provider', message: 'Provider operator wajib dipilih.' }]
    )
  }
  return detected
}

export const listDestinationNumbers = async (query) => {
  const { page, limit } = query
  const { rows, totalItems } = await findDestinationNumbers(query)

  return {
    items: rows.map(mapDestinationToDto),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  }
}

export const getDestinationDetail = async (id) => {
  const row = await findDestinationById(id)
  if (!row) {
    throw new AppError(
      `Nomor tujuan ${id} tidak ditemukan.`,
      404,
      'DESTINATION_NOT_FOUND'
    )
  }
  return mapDestinationToDto(row)
}

export const createDestinationNumber = async ({ name, phone, provider, tag }) => {
  const resolvedProvider = resolveProvider(phone, provider)

  const createdRow = await withTransaction(async (connection) => {
    const duplicate = await findDestinationByPhone(phone, null, connection)
    if (duplicate) {
      throw new AppError(
        `Nomor ini sudah terdaftar atas nama ${duplicate.customer_name}.`,
        409,
        'DUPLICATE_PHONE',
        [{ field: 'phone', message: 'Nomor tujuan harus unik.' }]
      )
    }

    const maxNum = await getMaxDestinationNumberForUpdate(connection)
    const newId = formatSequentialId('NTJ', maxNum, 3)

    await insertDestinationNumber(connection, {
      id: newId,
      customerName: name,
      phoneNumber: phone,
      providerName: resolvedProvider,
      categoryTag: tag,
    })

    return findDestinationById(newId, connection)
  })

  return mapDestinationToDto(createdRow)
}

export const updateDestinationNumber = async (
  id,
  { name, phone, provider, tag }
) => {
  const existing = await findDestinationById(id)
  if (!existing) {
    throw new AppError(
      `Nomor tujuan ${id} tidak ditemukan.`,
      404,
      'DESTINATION_NOT_FOUND'
    )
  }

  const resolvedProvider = resolveProvider(phone, provider)
  const duplicate = await findDestinationByPhone(phone, id)
  if (duplicate) {
    throw new AppError(
      `Nomor ini sudah terdaftar atas nama ${duplicate.customer_name}.`,
      409,
      'DUPLICATE_PHONE',
      [{ field: 'phone', message: 'Nomor tujuan harus unik.' }]
    )
  }

  await updateDestinationNumberById(id, {
    customerName: name,
    phoneNumber: phone,
    providerName: resolvedProvider,
    categoryTag: tag,
  })

  const updatedRow = await findDestinationById(id)
  return mapDestinationToDto(updatedRow)
}

export const deleteDestinationNumber = async (id) => {
  const affectedRows = await deleteDestinationNumberById(id)
  if (affectedRows === 0) {
    throw new AppError(
      `Nomor tujuan ${id} tidak ditemukan.`,
      404,
      'DESTINATION_NOT_FOUND'
    )
  }
  return { id }
}
