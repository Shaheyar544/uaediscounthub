import type { SupabaseClient } from '@supabase/supabase-js'
import type { PriceMonth } from '@/lib/monthly-prices'

export type MonthlyReading = {
  product_id: string | null
  store_id: string | null
  price: number
  recorded_at: string
}

export async function readMonthlyPrices(
  db: SupabaseClient,
  month: PriceMonth,
  scope?: { productId: string; storeId: string | null },
) {
  const readings: MonthlyReading[] = []
  const pageSize = 500
  for (let offset = 0; ; offset += pageSize) {
    let query = db.from('price_history')
      .select('product_id, store_id, price, recorded_at')
      .eq('currency', 'AED')
      .gt('price', 0)
      .gte('recorded_at', month.start)
      .lt('recorded_at', month.end)
      .lte('recorded_at', month.asOf)
      .order('recorded_at', { ascending: true })
      .order('id', { ascending: true })
    if (scope) {
      query = query.eq('product_id', scope.productId)
      query = scope.storeId ? query.eq('store_id', scope.storeId) : query.is('store_id', null)
    }
    const { data, error } = await query.range(offset, offset + pageSize - 1)
    if (error) throw error
    readings.push(...data.map(row => ({ ...row, price: Number(row.price) })))
    if (data.length < pageSize) return readings
  }
}
