import { AISummaryBlock }     from '@/components/product/AISummaryBlock'
import { PriceComparisonTable } from '@/components/product/PriceComparisonTable'
import { ProsConsGrid }         from '@/components/product/ProsConsGrid'
import { PriceHistoryChart }    from '@/components/product/PriceHistoryChart'
import { ProductGallery }       from '@/components/product/ProductGallery'
import { CouponSection }        from '@/components/product/CouponSection'
import { ShareButton }          from '@/components/product/ShareButton'
import { ArrowDown, ArrowUpRight, ChartNoAxesCombined, Info, ShieldCheck, Star } from 'lucide-react'
import { AffiliateLink } from '@/components/common/AffiliateLink'
import { formatPriceCheck } from '@/lib/price-checks'
import { sanitizeRichHtml } from '@/lib/sanitize-html'
import { createClient }      from '@/utils/supabase/server'
import { notFound }     from 'next/navigation'
import type { Metadata } from 'next'
import { PriceAlertTrigger } from '@/components/product/PriceAlertTrigger'
import { TrackView }         from '@/components/product/TrackView'
import Link from 'next/link'
import { getUaePriceMonth } from '@/lib/monthly-prices'
import { readMonthlyPrices } from '@/lib/monthly-price-history'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { slug, locale } = await params
  const supabase = await createClient()

  const { data: product } = await supabase
    .from('products')
    .select(`
      name_en, name_ar, description_en, description_ar, image_url,
      categories(name_en),
      product_prices(current_price)
    `)
    .eq('slug', slug)
    .single()

  if (!product) {
    return {
      title: 'Product Not Found | UAEDISCOUNTHUB',
    }
  }

  const isArabic = locale === 'ar'
  const productName = (isArabic && product.name_ar) ? product.name_ar : product.name_en
  const minPrice = Array.isArray(product.product_prices) && product.product_prices.length > 0
    ? Math.min(...product.product_prices.map((p: any) => Number(p.current_price || 0)).filter((p: number) => p > 0))
    : null

  const priceText = minPrice ? ` from AED ${minPrice}` : ''
  const title = isArabic
    ? `سعر ${productName} في الإمارات ومقارنة العروض | UAEDISCOUNTHUB`
    : `${productName} Price in UAE & Best Deals Comparison${priceText} | UAEDISCOUNTHUB`

  const description = isArabic
    ? `قارن أسعار ${productName} بين أمازون الإمارات، نون، شرف دي جي واحصل على أفضل صفقة مع تتبع الأسعار المباشر.`
    : `Compare ${productName} prices across Amazon AE, Noon, Sharaf DG and more. Best deals${priceText} with real-time price tracking and verified discount coupons.`

  const canonicalUrl = `https://uaediscounthub.com/${locale}/product/${slug}`

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'en-AE': `https://uaediscounthub.com/en/product/${slug}`,
        'ar-AE': `https://uaediscounthub.com/ar/product/${slug}`,
        'x-default': `https://uaediscounthub.com/en/product/${slug}`,
      },
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'UAEDISCOUNTHUB',
      images: product.image_url ? [{ url: product.image_url, alt: productName }] : undefined,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: product.image_url ? [product.image_url] : undefined,
    },
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { slug, locale } = await params
  const supabase = await createClient()

  // ── Fetch product ────────────────────────────────────────────────────────
  const { data: product, error } = await supabase
    .from('products')
    .select(`
      *,
      categories(name_en, slug),
      product_prices(
        current_price, original_price, discount_percent,
        affiliate_url, in_stock,
        stores(name, logo_url)
      )
    `)
    .eq('slug', slug)
    .single()

  if (error || !product) notFound()

  // ── Fetch multi-store prices ─────────────────────────────────────────────
  const { data: pspData } = await supabase
    .from('product_store_prices')
    .select(`
      price, original_price, discount_percent,
      affiliate_url, coupon_code, coupon_discount,
      in_stock, is_best_price, last_checked,
      stores(name, logo_url)
    `)
    .eq('product_id', product.id)
    .order('price', { ascending: true })

  const priceMonth = getUaePriceMonth()
  // Pick one retailer so prices from different storefronts never form one line.
  const { data: latestObservation, error: latestObservationError } = await supabase
    .from('price_history')
    .select('store_id, stores(name)')
    .eq('product_id', product.id)
    .eq('currency', 'AED')
    .gt('price', 0)
    .gte('recorded_at', priceMonth.start)
    .lt('recorded_at', priceMonth.end)
    .lte('recorded_at', priceMonth.asOf)
    .order('recorded_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (latestObservationError) console.error('Price history source lookup failed:', latestObservationError.message)
  let priceHistory: { price: number; recorded_at: string }[] = []
  if (latestObservation) {
    try {
      priceHistory = await readMonthlyPrices(supabase, priceMonth, {
        productId: product.id,
        storeId: latestObservation.store_id,
      })
    } catch (historyError) {
      console.error('Price history lookup failed:', historyError)
    }
  }
  const historicalStore = latestObservation?.stores as { name: string } | { name: string }[] | null | undefined
  const historyStore = Array.isArray(historicalStore) ? historicalStore[0]?.name : historicalStore?.name

  // ── Build price list ─────────────────────────────────────────────────────
  const categoryName  = (product.categories as any)?.name_en || 'Uncategorized'
  const categorySlug  = (product.categories as any)?.slug   || categoryName.toLowerCase()
  const specsObject   = typeof product.specifications === 'object' && product.specifications !== null
    ? product.specifications as Record<string, string> : {}
  const specsArray    = Object.entries(specsObject).map(([label, value]) => ({ label, value }))

  type FinalPrice = {
    store: string
    storeLogoUrl?: string
    price: number
    originalPrice: number
    discount: number
    inStock: boolean
    hasCOD: boolean
    hasTabby: boolean
    isLowest?: boolean
    affiliateUrl: string
    lastChecked?: string | null
    couponCode?: string
    couponDiscount?: string
  }

  let finalPrices: FinalPrice[] = []

  if (pspData && pspData.length > 0) {
    finalPrices = pspData.map((p, i) => {
      const store        = (p.stores as any)
      const originalPrice = p.original_price ?? p.price
      const discount      = originalPrice > p.price
        ? Math.round(((originalPrice - p.price) / originalPrice) * 100) : 0
      return {
        store:         store?.name ?? 'Unknown Store',
        storeLogoUrl:  store?.logo_url,
        price:         p.price,
        originalPrice,
        discount,
        inStock:       p.in_stock ?? true,
        hasCOD:        true,
        hasTabby:      true,
        isLowest:      p.is_best_price || i === 0,
        affiliateUrl:  p.affiliate_url || '#',
        lastChecked:   p.last_checked,
        couponCode:    p.coupon_code   || undefined,
        couponDiscount: p.coupon_discount || undefined,
      }
    })
  } else {
    const dbPrices = ((product.product_prices as any[]) || []).map(p => ({
      store:         p.stores?.name || 'Unknown Store',
      storeLogoUrl:  p.stores?.logo_url,
      price:         p.current_price,
      originalPrice: p.original_price ?? p.current_price,
      discount:      Math.round(p.discount_percent || 0),
      inStock:       p.in_stock,
      hasCOD:        true,
      hasTabby:      true,
      isLowest:      false,
      affiliateUrl:  p.affiliate_url || '#',
    }))

    if (dbPrices.length > 0) {
      dbPrices.sort((a, b) => a.price - b.price)
      dbPrices[0].isLowest = true
      finalPrices = dbPrices
    } else {
      finalPrices = [{
        store: 'Amazon AE', price: product.base_price,
        originalPrice: Math.round(product.base_price * 1.15), discount: 15,
        inStock: true, hasCOD: true, hasTabby: true, isLowest: true, affiliateUrl: '#',
      }]
    }
  }

  // ── Best price entry (first = cheapest) ───────────────────────────────────
  const bestPrice = finalPrices[0]
  const isArabic = locale === 'ar'
  const productName = (isArabic && product.name_ar) || product.name_en || product.name || 'Product'
  const firstTitlePart = productName.split(/[،,]/, 1)[0].trim()
  const displayName = productName.length > 95 && firstTitlePart.length >= 16 && firstTitlePart.length <= 80
    ? firstTitlePart
    : productName
  const priceNumber = new Intl.NumberFormat(isArabic ? 'ar-AE' : 'en-AE', { maximumFractionDigits: 2 })
  const hasStoreLink = /^https?:\/\//i.test(bestPrice.affiliateUrl)

  // ── All product images ────────────────────────────────────────────────────
  const allImages = [
    product.image_url,
    ...((product.images as string[] | null) || []),
  ].filter(Boolean) as string[]

  // ── Coupons (for CouponSection) ────────────────────────────────────────────
  const hasCoupons = finalPrices.some(p => p.couponCode)
  const sanitizedDescription = sanitizeRichHtml(product.description_en || product.description || '')

  const validPrices = finalPrices.map(p => p.price).filter(p => p > 0)
  const lowPrice = validPrices.length > 0 ? Math.min(...validPrices) : undefined
  const highPrice = validPrices.length > 0 ? Math.max(...validPrices) : undefined

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: locale === 'ar' && product.name_ar ? product.name_ar : (product.name_en || product.name),
    image: allImages.length > 0 ? allImages : (product.image_url ? [product.image_url] : undefined),
    description: locale === 'ar' && product.description_ar ? product.description_ar : product.description_en,
    category: categoryName,
    brand: {
      '@type': 'Brand',
      name: product.brand || 'Electronics',
    },
    offers: lowPrice ? {
      '@type': 'AggregateOffer',
      priceCurrency: 'AED',
      lowPrice: lowPrice,
      highPrice: highPrice || lowPrice,
      offerCount: finalPrices.length || 1,
      offers: finalPrices.map((p) => ({
        '@type': 'Offer',
        price: p.price,
        priceCurrency: 'AED',
        seller: {
          '@type': 'Organization',
          name: p.store,
        },
        availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: p.affiliateUrl || `https://uaediscounthub.com/${locale}/product/${slug}`,
      })),
    } : undefined,
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: locale === 'ar' ? 'الرئيسية' : 'Home',
        item: `https://uaediscounthub.com/${locale}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: categoryName,
        item: `https://uaediscounthub.com/${locale}/category/${categorySlug}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name_en || product.name,
        item: `https://uaediscounthub.com/${locale}/product/${slug}`,
      },
    ],
  }

  return (
    <div className="product-page-container w-full max-w-[1200px] mx-auto px-4 md:px-6 py-4 sm:py-6 md:py-10">
      {/* Product & Breadcrumb Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {/* Track this product view for "Recently Viewed" on homepage */}
      <TrackView
        id={product.id}
        slug={product.slug}
        name={product.name_en || product.name || ''}
        image_url={product.image_url}
        price={bestPrice.price}
      />

      <nav aria-label={isArabic ? 'مسار التنقل' : 'Breadcrumb'} className="mb-3 flex min-w-0 items-center gap-2 text-xs font-medium text-muted-foreground sm:mb-5 sm:text-sm">
        <Link href={`/${locale}`} className="shrink-0 hover:text-primary">{isArabic ? 'الرئيسية' : 'Home'}</Link>
        <ChevronRight className="size-3 shrink-0 opacity-50 rtl:rotate-180" aria-hidden="true" />
        <Link href={`/${locale}/category/${categorySlug}`} className="min-w-0 truncate hover:text-primary">{categoryName}</Link>
        <ChevronRight className="size-3 shrink-0 opacity-50 rtl:rotate-180" aria-hidden="true" />
        <span aria-current="page" className="truncate text-foreground">{displayName}</span>
      </nav>

      <section aria-labelledby="product-title" className="mb-9 grid grid-cols-[minmax(0,1fr)] items-start gap-y-4 rounded-[28px] border border-border bg-card p-3 shadow-[0_20px_50px_-40px_#18335555] sm:p-5 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] md:grid-rows-[auto_auto_1fr] md:gap-x-6 lg:mb-12 lg:gap-x-10 lg:p-6">
        <div className="flex min-w-0 flex-col gap-2 px-1 pt-1 sm:gap-4 md:col-start-2 md:row-start-1 md:px-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold">
              <Link href={`/${locale}/category/${categorySlug}`} className="rounded-full bg-secondary px-3 py-1.5 text-primary hover:underline">
                {categoryName}
              </Link>
              {product.brand && <span className="text-foreground/70">{product.brand}</span>}
            </div>
            <ShareButton title={productName} price={bestPrice.price} />
          </div>
          <div>
            <h1 id="product-title" className="font-display text-[clamp(1.65rem,4vw,3.15rem)] font-semibold leading-[1.08] tracking-[-0.04em] [overflow-wrap:anywhere] md:text-[clamp(1.9rem,3.2vw,3.15rem)]">
              {displayName}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-foreground/75">
              {product.model && <span>{isArabic ? 'الموديل' : 'Model'} <bdi className="font-mono font-semibold text-foreground">{product.model}</bdi></span>}
              {(product.sku || product.asin) && <span>SKU <bdi className="font-mono font-semibold text-foreground">{product.sku || product.asin}</bdi></span>}
              {(product.rating > 0 || product.rating_count > 0) && (
                <span className="inline-flex items-center gap-1.5">
                  <Star className="size-3.5 fill-[#c38b3a] text-[#c38b3a]" aria-hidden="true" />
                  {product.rating > 0 && <strong className="text-foreground">{product.rating}</strong>}
                  {product.rating_count > 0 && <span>{priceNumber.format(product.rating_count)} {isArabic ? 'تقييم' : 'reviews'}</span>}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="min-w-0 rounded-[20px] border border-[#284662] bg-[radial-gradient(ellipse_at_top_right,#234b6e,#10243b_68%)] p-4 text-white sm:p-5 md:col-start-2 md:row-start-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#cadbed]">
                {bestPrice.lastChecked
                  ? (isArabic ? 'آخر سعر مسجّل' : 'Last checked price')
                  : (isArabic ? 'السعر التقديري' : 'Estimated price')}
              </p>
              {bestPrice.price > 0 ? (
                <p className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="text-sm font-semibold text-[#cadbed]">AED</span>
                  <bdi className="font-display text-[clamp(2rem,8.8vw,2.55rem)] font-semibold leading-none tracking-tight tabular-nums">{priceNumber.format(bestPrice.price)}</bdi>
                  {hasStoreLink && bestPrice.originalPrice > bestPrice.price && (
                    <del className="text-xs text-[#cadbed]">AED {priceNumber.format(bestPrice.originalPrice)}</del>
                  )}
                </p>
              ) : <p className="mt-1 font-display text-xl">{isArabic ? 'السعر غير متاح' : 'Price unavailable'}</p>}
            </div>
            {hasStoreLink && (
              <div className="hidden items-center gap-2.5 rounded-xl bg-white/10 py-1.5 pe-3 ps-1.5 text-xs font-semibold sm:inline-flex">
                {bestPrice.storeLogoUrl && <img src={bestPrice.storeLogoUrl} alt="" className="size-6 rounded-md bg-white object-contain p-1 sm:size-8" />}
                <span className={bestPrice.storeLogoUrl ? '' : 'ps-1.5'}>{bestPrice.store}</span>
              </div>
            )}
          </div>
          {bestPrice.lastChecked && <p className="mt-2 text-xs text-[#cadbed]">{formatPriceCheck(bestPrice.lastChecked)}</p>}
          <div className="mt-3">
            {hasStoreLink ? (
              <AffiliateLink href={bestPrice.affiliateUrl} productId={product.id} productName={productName} storeName={bestPrice.store}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f2d6a9] px-3 py-2.5 text-center text-sm font-bold text-[#211b18] transition-colors hover:bg-[#ffe7c0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                {isArabic ? `عرض في ${bestPrice.store}` : `View at ${bestPrice.store}`} <ArrowUpRight className="size-4 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
              </AffiliateLink>
            ) : (
              <a href="#pricing" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/25 px-3 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                {isArabic ? 'مقارنة الأسعار' : 'Compare prices'} <ArrowDown className="size-4 shrink-0" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        <div className="min-w-0 md:col-start-1 md:row-span-3 md:row-start-1">
          <ProductGallery images={allImages} productName={productName} />
        </div>

        <div className="flex min-w-0 flex-col gap-3 px-1 pb-2 md:col-start-2 md:row-start-3 md:px-0">
          <div className="flex flex-wrap items-center gap-x-4">
            {hasStoreLink && (
              <a href="#pricing" className="inline-flex min-h-11 items-center gap-2 rounded-md text-xs font-semibold text-primary hover:underline">
                <ArrowDown className="size-4" aria-hidden="true" /> {isArabic ? 'مقارنة الأسعار' : 'Compare prices'}
              </a>
            )}
            <a href="#price-history" className="inline-flex min-h-11 items-center gap-2 rounded-md text-xs font-semibold text-primary hover:underline">
              <ChartNoAxesCombined className="size-4" aria-hidden="true" /> {isArabic ? 'سجل الأسعار' : 'Price history'}
            </a>
            <a href="#product-details" className="inline-flex min-h-11 items-center gap-2 rounded-md text-xs font-semibold text-primary hover:underline">
              <Info className="size-4" aria-hidden="true" /> {isArabic ? 'تفاصيل المنتج' : 'Product details'}
            </a>
          </div>
          {hasCoupons && <CouponSection prices={finalPrices} teaserOnly />}
          <PriceAlertTrigger productId={product.id} productName={productName} />
        </div>
      </section>

      {product.ai_summary_en && <AISummaryBlock text={product.ai_summary_en} />}

      <div id="price-history" className="scroll-mt-24">
        <PriceHistoryChart history={priceHistory} store={historyStore} month={priceMonth} />
      </div>

      {/* FIX 6: Pros & Cons — hidden when no real data */}
      <ProsConsGrid pros={product.pros ?? undefined} cons={product.cons ?? undefined} />

      {/* Live Pricing Table */}
      <div className="mb-8 scroll-mt-20" id="pricing">
        <PriceComparisonTable prices={finalPrices} />
      </div>

      {/* FIX 7B: Redesigned Coupon Section */}
      {hasCoupons && <CouponSection prices={finalPrices} />}

      <section id="product-details" aria-labelledby="product-details-title" className="mb-8 scroll-mt-24 rounded-[24px] border border-border bg-card p-5 sm:p-8">
        <h2 id="product-details-title" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          {isArabic ? 'تفاصيل المنتج' : 'Product details'}
        </h2>
        {displayName !== productName && <p className="mt-3 max-w-[78ch] text-sm leading-6 text-foreground/75">{productName}</p>}
        {specsArray.length > 0 && (
          <dl className="mt-5 grid gap-x-8 sm:grid-cols-2">
            {specsArray.map((spec, i) => (
              <div key={i} className="flex justify-between gap-4 border-t border-border py-3 text-sm">
                <dt className="text-muted-foreground">{spec.label}</dt>
                <dd className="text-end font-semibold">{spec.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {sanitizedDescription && (
          <div
            dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
            className="prose prose-sm mt-5 max-w-[88ch] dark:prose-invert prose-li:my-2 prose-a:text-primary"
          />
        )}
      </section>

      <aside className="flex items-start gap-3 rounded-2xl border border-border bg-secondary/60 p-4 text-sm sm:items-center sm:gap-4 sm:p-5">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="leading-relaxed text-foreground/75">
          {isArabic
            ? 'قد تختلف الأسعار والتوصيل والضمان حسب المتجر. راجع تفاصيل العرض قبل الطلب.'
            : 'Prices, delivery and warranty vary by retailer. Check the offer details before you order.'}
        </p>
      </aside>

    </div>
  )
}

function ChevronRight(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24"
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}
