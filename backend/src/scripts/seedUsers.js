/**
 * Script seed password hash bcrypt untuk akun DEMO lokal pada tabel `users`.
 * HANYA untuk environment development/demo — BUKAN kredensial produksi nyata.
 *
 * Cara pakai: npm run seed:users
 */
import bcrypt from 'bcryptjs'
import { closeDatabasePool } from '../config/db.js'
import { updatePasswordHash, findById } from '../repositories/userRepository.js'

const SALT_ROUNDS = 10

const DEMO_USERS = [
  {
    id: 'USR-001',
    email: 'admin@arus.id',
    password: process.env.DEMO_ADMIN_PASSWORD || 'admin123',
  },
  {
    id: 'USR-002',
    email: 'operator@arus.id',
    password: process.env.DEMO_OPERATOR_PASSWORD || 'operator123',
  },
  {
    id: 'USR-003',
    email: 'rizky.operator@arus.id',
    password: process.env.DEMO_RIZKY_PASSWORD || 'operator123',
  },
]

const runSeed = async () => {
  try {
    let updated = 0

    for (const demoUser of DEMO_USERS) {
      const existing = await findById(demoUser.id)
      if (!existing) {
        console.warn(
          `[SEED] Melewati ${demoUser.id} (${demoUser.email}) — baris belum ada. Pastikan demoData.sql sudah di-import.`
        )
        continue
      }

      const passwordHash = await bcrypt.hash(demoUser.password, SALT_ROUNDS)
      await updatePasswordHash(demoUser.id, passwordHash)
      updated += 1
      console.log(`[SEED] Hash bcrypt diperbarui untuk ${demoUser.id} (${demoUser.email})`)
    }

    console.log(`[SEED] Selesai. Total akun demo diperbarui: ${updated}/${DEMO_USERS.length}`)
  } catch (error) {
    console.error('[SEED] Gagal memperbarui password hash akun demo:', error.message)
    process.exitCode = 1
  } finally {
    await closeDatabasePool()
  }
}

runSeed()
