/**
 * Melindungi sel CSV dari formula injection (Excel/Sheets)
 * dan melakukan escaping RFC 4180 secara aman.
 * @param {unknown} rawValue
 * @returns {string}
 */
const escapeCsvCell = (rawValue) => {
  if (rawValue === null || rawValue === undefined) return ''
  let str = String(rawValue)

  // Cegah formula injection bila diawali karakter kontrol/formula
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }

  return str
}

/**
 * Membangun string CSV UTF-8 dari daftar header dan baris data.
 * @param {string[]} headers
 * @param {Array<Array<unknown>>} rows
 * @returns {string}
 */
export const buildCsv = (headers, rows) => {
  const headerLine = headers.map(escapeCsvCell).join(',')
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','))
  return [headerLine, ...bodyLines].join('\r\n') + '\r\n'
}
