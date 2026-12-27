import { checkDatabaseConnection } from '../repositories/healthRepository.js'

const formatIsoWib = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date)

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}:${map.second}+07:00`
}

/**
 * Mengambil status kesehatan server dan koneksi database.
 */
export const getHealthStatus = async () => {
  let isDatabaseConnected = false

  try {
    isDatabaseConnected = await checkDatabaseConnection()
  } catch (error) {
    console.error('Health check DB error:', error.code || error.message)
    isDatabaseConnected = false
  }

  if (!isDatabaseConnected) {
    return {
      isHealthy: false,
      payload: {
        service: 'arus-digital-backend',
        status: 'degraded',
        database: 'disconnected',
      },
    }
  }

  return {
    isHealthy: true,
    payload: {
      service: 'arus-digital-backend',
      status: 'ok',
      database: 'connected',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: formatIsoWib(),
    },
  }
}
