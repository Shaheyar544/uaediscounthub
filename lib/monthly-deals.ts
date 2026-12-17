import type { SupabaseClient } from '@supabase/supabase-js'
import type { PublicDeal } from '@/components/deals/DealsCatalog'
import { readMonthlyPrices, type MonthlyReading } from '@/lib/monthly-price-history'
import { monthlyPriceDrop, type PriceMonth } from '@/lib/monthly-prices'
import { PRICE_STALE_AFTER_MS } from '@/lib/price-checks'

type PriceRange = { opening: MonthlyReading; latest: MonthlyReading }

export async function getMonthlyDeals(db: SupabaseClient, month: PriceMonth): Promise<PublicDeal[]> {
  const history = await readMonthlyPrices(db, month)
  const cutoff = new Date(Date.parse(month.asOf) - PRICE_STALE_AFTER_MS).toISOString()
  const ranges = new Map<string, PriceRange>()
  for (const point of history) {
    if (!point.product_id || !point.store_id) continue
    const key = `${point.product_id}/${point.store_id}`
    const range = ranges.get(key)
    if (range) range.latest = point
    else ranges.set(key, { opening: point, latest: point })
  }

  const candidates = new Map<string, PriceRange & { discount: number }>()
  for (const [key, range] of ranges) {
    const discount = monthlyPriceDrop(range.opening.price, range.latest.price)
    if (discount !== null && Date.parse(range.latest.recorded_at) >= Date.parse(cutoff)) {
      candidates.set(key, { ...range, discount })
    }
  }

  const productIds = [...new Set(Array.from(candidates.values()).flatMap(({ latest }) => latest.product_id ?? []))]
  const bestByProduct = new Map<string, PublicDeal>()
  for (let index = 0; index < productIds.length; index += 50) {
    const { data, error } = await db.from('product_store_prices')
      .select(`
        product_id, store_id, price, affiliate_url, last_checked,
        products!inner(name_en, slug, image_url, thumbnail_url, categories(id, name_en, slug)),
        stores!inner(id, name, logo_url)
      `)
      .in('product_id', productIds.slice(index, index + 50))
      .eq('products.is_active', true)
      .eq('in_stock', true)
      .gte('last_checked', cutoff)
      .lte('last_checked', month.asOf)
    if (error) throw error

    for (const offer of data) {
      const candidate = candidates.get(`${offer.product_id}/${offer.store_id}`)
      const current = Number(offer.price)
      if (!candidate || candidate.latest.price !== current) continue
      const product = one(offer.products)
      const store = one(offer.stores)
      if (!product?.slug || !store) continue
      const category = one(product.categories)
      const existing = bestByProduct.get(offer.product_id)
      if (existing?.currentPrice != null && existing.currentPrice <= current) continue
      bestByProduct.set(offer.product_id, {
        id: `monthly-${offer.product_id}`,
        title: product.name_en ?? 'Product',
        imageUrl: product.image_url ?? product.thumbnail_url ?? null,
        currentPrice: current,
        originalPrice: candidate.opening.price,
        discountPercent: candidate.discount,
        affiliateUrl: offer.affiliate_url ?? null,
        expiresAt: null,
        createdAt: candidate.latest.recorded_at,
        monthlyOpeningAt: candidate.opening.recorded_at,
        productSlug: product.slug,
        retailer: { id: store.id, name: store.name ?? 'Retailer', logoUrl: store.logo_url ?? null },
        category: category ? { id: category.id, name: category.name_en ?? 'Other', slug: category.slug ?? null } : null,
      })
    }
  }
  return [...bestByProduct.values()]
}

function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? value[0] ?? null : value ?? null
}
