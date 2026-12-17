import { createClient } from '@/utils/supabase/server'
import { CouponsPageClient } from '@/components/coupons/CouponsPageClient'
import { Metadata } from 'next'

export const revalidate = 900 // 15-min ISR

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const isArabic = locale === 'ar'
  const title = isArabic
    ? 'أكواد خصم وكوبونات الإمارات 2026 | UAEDISCOUNTHUB'
    : 'Verified UAE Coupon Codes & Promo Codes 2026 | UAEDISCOUNTHUB'
  const description = isArabic
    ? 'احصل على أقوى أكواد خصم وكوبونات فعالة لأمازون الإمارات، نون، شرف دي جي، كارفور والمزيد. محدثة يومياً.'
    : 'Find verified coupon codes for Amazon UAE, Noon, Sharaf DG, Carrefour & more. Updated daily. Copy & save instantly.'

  const canonicalUrl = `https://uaediscounthub.com/${locale}/coupons`

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en-AE': 'https://uaediscounthub.com/en/coupons',
        'ar-AE': 'https://uaediscounthub.com/ar/coupons',
        'x-default': 'https://uaediscounthub.com/en/coupons',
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

export default async function CouponsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()
  const now = new Date().toISOString()

  // ── Fetch active coupons with store info ──────────────────
  const { data: coupons } = await supabase
    .from('coupons')
    .select(
      `
      id, code, title_en, title_ar, description_en,
      discount_type, discount_value, min_order_value,
      max_uses, current_uses, is_verified, is_exclusive,
      expires_at, click_count, created_at,
      stores (
        id, slug, name, logo_url, base_url, affiliate_base_url
      )
    `
    )
    .eq('is_active', true)
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .order('is_verified', { ascending: false })
    .order('click_count', { ascending: false })
    .order('created_at', { ascending: false })

  // ── Fetch stores for filter bar ───────────────────────────
  const { data: stores } = await supabase
    .from('stores')
    .select('id, slug, name, logo_url')
    .eq('is_active', true)
    .order('name')

  // ── Compute trust score per store (% verified) ────────────
  const storeTrustMap: Record<string, number> = {}
  if (coupons) {
    const storeGroups: Record<string, { total: number; verified: number }> = {}
    coupons.forEach((c: any) => {
      const sid = c.stores?.id
      if (!sid) return
      if (!storeGroups[sid]) storeGroups[sid] = { total: 0, verified: 0 }
      storeGroups[sid].total++
      if (c.is_verified) storeGroups[sid].verified++
    })
    Object.entries(storeGroups).forEach(([sid, g]) => {
      storeTrustMap[sid] =
        g.total > 0 ? Math.round((g.verified / g.total) * 100) : 0
    })
  }

  return (
    <CouponsPageClient
      coupons={(coupons as any[]) ?? []}
      stores={(stores as any[]) ?? []}
      storeTrustMap={storeTrustMap}
      locale={locale}
    />
  )
}
