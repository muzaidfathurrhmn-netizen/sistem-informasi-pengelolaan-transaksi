import app from './app.js'
import { env } from './config/env.js'
import { pingDatabase, closeDatabasePool } from './config/db.js'

const startServer = async () => {
  // Pengecekan awal database (tidak menghentikan server agar /api/v1/health dapat melapor 503 bila DB offline)
  try {
    await pingDatabase()
    console.log(`[DB] Terhubung ke MySQL (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME})`)
  } catch (error) {
    console.warn(
      `[DB] Peringatan: Belum dapat terhubung ke MySQL (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}) — ${error.code || error.message}`
    )
  }

  const server = app.listen(env.PORT, () => {
    console.log(
      `[SERVER] arus-digital-backend berjalan di http://localhost:${env.PORT}/api/v1 (mode: ${env.NODE_ENV})`
    )
  })

  const shutdown = (signal) => {
    console.log(`\n[SERVER] Menerima sinyal ${signal}. Menutup server secara bersih...`)
    server.close(async () => {
      try {
        await closeDatabasePool()
        console.log('[DB] Pool koneksi MySQL ditutup.')
      } catch (error) {
        console.error('[DB] Gagal menutup pool MySQL:', error.message)
      } finally {
        process.exit(0)
      }
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

startServer()
