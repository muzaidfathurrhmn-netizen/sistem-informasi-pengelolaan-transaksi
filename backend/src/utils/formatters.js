const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

/**
 * Format angka menjadi Rupiah (contoh: Rp50.000).
 * @param {number} value
 * @returns {string}
 */
export const formatRupiah = (value) => {
  const num = Number(value) || 0
  return `Rp${Math.round(num).toLocaleString('id-ID')}`
}

/**
 * Format string DATE 'YYYY-MM-DD' menjadi '02 Nov 2026' tanpa pergeseran timezone.
 * @param {string|null|undefined} dateString
 * @returns {string}
 */
export const formatDateId = (dateString) => {
  if (!dateString) return '-'
  const match = String(dateString).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return String(dateString)

  const [, year, month, day] = match
  const monthIdx = Number(month) - 1
  const monthLabel = MONTHS_ID[monthIdx] || month
  return `${day} ${monthLabel} ${year}`
}

/**
 * Format string DATETIME 'YYYY-MM-DD HH:mm:ss' menjadi '02 Nov 2026, 09:42'.
 * @param {string|null|undefined} dateTimeString
 * @returns {string}
 */
export const formatDateTimeId = (dateTimeString) => {
  if (!dateTimeString) return '-'
  const match = String(dateTimeString).match(
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/
  )
  if (!match) return formatDateId(dateTimeString)

  const [, year, month, day, hour, minute] = match
  const monthIdx = Number(month) - 1
  const monthLabel = MONTHS_ID[monthIdx] || month
  return `${day} ${monthLabel} ${year}, ${hour}:${minute}`
}

/**
 * Mengembalikan tanggal hari ini dalam format 'YYYY-MM-DD' zona waktu Asia/Jakarta.
 * @returns {string}
 */
export const getTodayIsoWib = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${map.year}-${map.month}-${map.day}`
}

/**
 * Mengembalikan tanggal dan datetime saat ini zona waktu Asia/Jakarta.
 * @returns {{ yy: string, mm: string, dd: string, dateIso: string, dateTimeSql: string }}
 */
export const getNowWibParts = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date())
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  const dateIso = `${map.year}-${map.month}-${map.day}`
  return {
    yy: map.year.slice(-2),
    mm: map.month,
    dd: map.day,
    dateIso,
    dateTimeSql: `${dateIso} ${map.hour}:${map.minute}:${map.second}`,
  }
}

/**
 * Menyamar nomor HP untuk tampilan tabel/riwayat (contoh: 0812••••8821).
 * @param {string} phone
 * @returns {string}
 */
export const maskPhoneNumber = (phone) => {
  const raw = String(phone || '').trim()
  if (raw.length <= 8) return raw
  return `${raw.slice(0, 4)}••••${raw.slice(-4)}`
}
