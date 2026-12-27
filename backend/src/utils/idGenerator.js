import crypto from 'node:crypto'

/**
 * Membentuk ID sekuensial berformat PREFIX-XXX (contoh: PLS-006, NTJ-005, LOG-004).
 * @param {string} prefix
 * @param {number} currentMax
 * @param {number} [padLength=3]
 */
export const formatSequentialId = (prefix, currentMax, padLength = 3) => {
  const next = (Number(currentMax) || 0) + 1
  return `${prefix}-${String(next).padStart(padLength, '0')}`
}

/**
 * Membentuk ID transaksi berformat TRX-YYMMDD-XXXX dengan suffix acak kriptografis.
 * @param {{ yy: string, mm: string, dd: string }} dateParts
 */
export const generateTransactionId = ({ yy, mm, dd }) => {
  const suffix = String(crypto.randomInt(1000, 10000))
  return `TRX-${yy}${mm}${dd}-${suffix}`
}
