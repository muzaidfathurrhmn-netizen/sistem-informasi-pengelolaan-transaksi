/**
 * Deteksi otomatis provider operator seluler dari 4 digit prefix nomor Indonesia.
 * Diselaraskan 100% dengan frontend src/pages/NomorTujuanPage.jsx.
 * @param {string} phone
 * @returns {'Telkomsel'|'XL'|'Indosat'|'Tri'|'Smartfren'|null}
 */
export const detectProviderFromPhone = (phone) => {
  const clean = String(phone || '').replace(/[^0-9]/g, '')
  if (clean.length < 4) return null
  const prefix = clean.slice(0, 4)

  if (['0811', '0812', '0813', '0821', '0822', '0823', '0852', '0853'].includes(prefix)) {
    return 'Telkomsel'
  }
  if (['0817', '0818', '0819', '0859', '0877', '0878'].includes(prefix)) {
    return 'XL'
  }
  if (['0814', '0815', '0816', '0855', '0856', '0857', '0858'].includes(prefix)) {
    return 'Indosat'
  }
  if (['0895', '0896', '0897', '0898', '0899'].includes(prefix)) {
    return 'Tri'
  }
  if (
    ['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'].includes(
      prefix
    )
  ) {
    return 'Smartfren'
  }
  return null
}
