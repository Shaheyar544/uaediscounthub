export const PRICE_STALE_AFTER_MS = 24 * 60 * 60 * 1000

const dubaiDateTime = new Intl.DateTimeFormat('en-AE', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Dubai',
})

export function formatPriceCheck(timestamp?: string | null) {
  if (!timestamp) return null
  const epoch = Date.parse(timestamp)
  return Number.isFinite(epoch) ? `${dubaiDateTime.format(epoch)} (UAE time)` : null
}
