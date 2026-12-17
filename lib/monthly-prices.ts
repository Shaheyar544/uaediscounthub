const UAE_OFFSET_MS = 4 * 60 * 60 * 1000
export const MONTHLY_DEAL_DROP = 20

export function getUaePriceMonth(now = new Date()) {
  // The UAE uses UTC+04:00 year-round.
  const local = new Date(now.getTime() + UAE_OFFSET_MS)
  const year = local.getUTCFullYear()
  const month = local.getUTCMonth()
  return {
    start: new Date(Date.UTC(year, month, 1) - UAE_OFFSET_MS).toISOString(),
    end: new Date(Date.UTC(year, month + 1, 1) - UAE_OFFSET_MS).toISOString(),
    asOf: now.toISOString(),
  }
}

export type PriceMonth = ReturnType<typeof getUaePriceMonth>

export function monthlyPriceDrop(opening: number, latest: number) {
  const openingFils = Math.round(opening * 100)
  const latestFils = Math.round(latest * 100)
  if (!Number.isFinite(openingFils) || !Number.isFinite(latestFils) || openingFils <= 0 || latestFils <= 0) {
    return null
  }
  const difference = openingFils - latestFils
  return difference * 100 >= openingFils * MONTHLY_DEAL_DROP
    ? Math.floor(difference * 100 / openingFils)
    : null
}
