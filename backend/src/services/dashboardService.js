import {
  getTransactionMetrics,
  getLatestTransactions,
} from '../repositories/dashboardRepository.js'
import { formatDateTimeId } from '../utils/formatters.js'

const calcPercentage = (part, total) => {
  if (total <= 0) return 0
  return Number(((part / total) * 100).toFixed(1))
}

/**
 * Menghitung ringkasan KPI dashboard beserta 4 transaksi terbaru.
 */
export const getDashboardSummary = async () => {
  const [rawMetrics, latestRows] = await Promise.all([
    getTransactionMetrics(),
    getLatestTransactions(4),
  ])

  const totalCount = Number(rawMetrics?.total_count || 0)
  const successCount = Number(rawMetrics?.success_count || 0)
  const pendingCount = Number(rawMetrics?.pending_count || 0)
  const failedCount = Number(rawMetrics?.failed_count || 0)
  const totalVolume = Number(rawMetrics?.total_volume || 0)

  const latestTransactions = latestRows.map((row) => ({
    id: row.id,
    date: formatDateTimeId(row.transaction_at),
    dateIso: row.transaction_date,
    customer: row.customer_name_snapshot,
    phone: row.phone_masked,
    product: row.product_label_snapshot,
    amount: Number(row.total_amount),
    status: row.trx_status,
    operator: row.operator_name_snapshot,
  }))

  return {
    metrics: {
      totalCount,
      successCount,
      pendingCount,
      failedCount,
      totalVolume,
      successPct: calcPercentage(successCount, totalCount),
      pendingPct: calcPercentage(pendingCount, totalCount),
      failedPct: calcPercentage(failedCount, totalCount),
    },
    latestTransactions,
  }
}
