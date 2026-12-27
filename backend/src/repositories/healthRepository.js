import { pingDatabase } from '../config/db.js'

/**
 * Memeriksa konektivitas database MySQL melalui pool mysql2/promise.
 * @returns {Promise<boolean>}
 */
export const checkDatabaseConnection = async () => {
  return pingDatabase()
}
