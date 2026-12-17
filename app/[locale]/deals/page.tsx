import { createClient } from '@/utils/supabase/server'
import type { Metadata } from 'next'
import { DealsCatalog, type PublicDeal } from '@/components/deals/DealsCatalog'
import { getMonthlyDeals } from '@/lib/monthly-deals'
import { getUaePriceMonth } from '@/lib/monthly-prices'

export const revalidate = 300

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const isArabic = locale === 'ar'
  const title = isArabic
    ? 'أفضل العروض وتخفيضات اليوم في الإمارات | UAEDISCOUNTHUB'
    : 'Today\'s Best Tech Deals & Price Drops in UAE | UAEDISCOUNTHUB'
  const description = isArabic
    ? 'اكتشف أفضل صفقات الإلكترونيات والأسعار المحدثة وتخفيضات اليوم في الإمارات والسعودية والخليج.'
    : 'Discover live UAE tech deals, price drops, and verified savings across Amazon AE, Noon, and Sharaf DG.'

  const canonicalUrl = `https://uaediscounthub.com/${locale}/deals`

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en-AE': 'https://uaediscounthub.com/en/deals',
        'ar-AE': 'https://uaediscounthub.com/ar/deals',
        'x-default': 'https://uaediscounthub.com/en/deals',
      },
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'UAEDISCOUNTHUB',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

function asNumber(value: unknown) {
  if (value === null || value === undefined || value === '') return null
  const number = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

function first<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null
}

export default async function DealsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const supabase = await createClient()
  const month = getUaePriceMonth()
  const now = month.asOf

  const [curated, monthly] = await Promise.allSettled([supabase
    .from('deals')
    .select(`
      id, title_en, image_url, deal_price, final_price, original_price, discount_percent,
      affiliate_url, expires_at, starts_at, created_at, is_active,
      products ( name_en, slug, image_url, thumbnail_url, categories ( id, name_en, slug ) ),
      stores ( id, name, logo_url )
    `)
    .eq('is_active', true)
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .order('created_at', { ascending: false })
    .limit(120), getMonthlyDeals(supabase, month)])
  const data = curated.status === 'fulfilled' ? curated.value.data : null
  const error = curated.status === 'fulfilled' ? curated.value.error : curated.reason
  if (monthly.status === 'rejected') console.error('Monthly price drops could not be loaded:', monthly.reason)

  const deals: PublicDeal[] = ((data ?? []) as any[]).map((deal) => {
    const product = first(deal.products)
    const store = first(deal.stores)
    const category = first(product?.categories)
    return {
      id: deal.id,
      title: deal.title_en ?? product?.name_en ?? 'Untitled deal',
      imageUrl: deal.image_url ?? product?.image_url ?? product?.thumbnail_url ?? null,
      currentPrice: asNumber(deal.final_price) ?? asNumber(deal.deal_price),
      originalPrice: asNumber(deal.original_price),
      discountPercent: asNumber(deal.discount_percent),
      affiliateUrl: deal.affiliate_url ?? null,
      expiresAt: deal.expires_at ?? null,
      createdAt: deal.created_at ?? null,
      productSlug: product?.slug ?? null,
      retailer: store ? { id: store.id, name: store.name ?? 'Retailer', logoUrl: store.logo_url ?? null } : null,
      category: category ? { id: category.id, name: category.name_en ?? 'Other', slug: category.slug ?? null } : null,
    }
  })

  return <DealsCatalog
    locale={locale}
    deals={[...deals, ...(monthly.status === 'fulfilled' ? monthly.value : [])]}
    errorMessage={error ? 'Deals are temporarily unavailable. Please try again shortly.' : null}
    monthlyUnavailable={monthly.status === 'rejected'}
  />
}
