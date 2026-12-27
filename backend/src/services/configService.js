import { findPublicConfigs } from '../repositories/configRepository.js'

const parseConfigValue = (value, type) => {
  if (type === 'number') {
    const num = Number(value)
    return Number.isNaN(num) ? 0 : num
  }
  if (type === 'boolean') {
    return value === 'true' || value === '1'
  }
  if (type === 'json') {
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }
  return value
}

/**
 * Mengembalikan map konfigurasi publik yang sudah dikonversi sesuai value_type.
 */
export const getPublicConfigsMap = async () => {
  const rows = await findPublicConfigs()
  const configMap = {}

  for (const row of rows) {
    configMap[row.config_key] = parseConfigValue(row.config_value, row.value_type)
  }

  return configMap
}
