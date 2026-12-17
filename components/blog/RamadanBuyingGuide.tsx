import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, CalendarDays, ChevronDown, Gift, MoonStar } from 'lucide-react'
import { AffiliateLink } from '@/components/common/AffiliateLink'
import { ReadingProgressBar } from '@/components/blog/ReadingProgressBar'
import { ShareBar } from '@/components/blog/ShareBar'
import { sanitizeRichHtml } from '@/lib/sanitize-html'
import { formatPriceCheck, PRICE_STALE_AFTER_MS } from '@/lib/price-checks'
import { createClient } from '@/utils/supabase/server'
import type { BlogPost } from '@/types/blog'

export const RAMADAN_GUIDE_SLUG = 'ultimate-guide-ramadan-sales-2025'

const shortcuts = [
  { title: 'Break the bulk-pack illusion', detail: 'Divide the final shelf price by the usable weight or number of portions. If a bigger pack wins only because the smaller pack has a different unit label, compare both in AED per kilo before adding either to your basket.' },
  { title: 'Try the no-coupon checkout', detail: 'Save two baskets: one with the code and one with the cheaper seller, pickup option or smaller pack. A higher minimum spend can erase the saving if you add items that weren’t on your list.' },
  { title: 'Give your future self one free evening', detail: 'Instead of buying another gadget, double a recipe you already cook and freeze a second portion. If you still need an appliance, pick the one that solves a recurring job and that you have room to store.' },
]

const kitchenSlugs = ['nutricook-smart-pot-eko-1000-watts', 'ninja-air-fryer-max-pro-62l', 'nespresso-inissia-coffee-machine-by-nespresso']
const currency = new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 2 })

type Offer = { id: string; title: string; price: number; href: string; retailer: string; note: string; image: string | null; productSlug: string | null }
function safeUrl(input: string | null) {
  if (!input) return null
  try {
    const url = new URL(input)
    return url.protocol === 'https:' ? url.href : null
  } catch { return null }
}

function one<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value
}

async function getRamadanOffers(): Promise<{ seasonal: Offer[]; kitchen: Offer[] }> {
  const db = await createClient()
  const now = new Date()
  const asOf = now.toISOString()
  const cutoff = new Date(now.getTime() - PRICE_STALE_AFTER_MS).toISOString()
  const [promotions, offers] = await Promise.all([
    db.from('deals')
      .select('id,title_en,deal_price,final_price,affiliate_url,image_url,expires_at,products(slug,image_url),stores(name)')
      .eq('is_active', true)
      .or('title_en.ilike.%ramadan%,title_en.ilike.%ramzan%,title_en.ilike.%iftar%,title_en.ilike.%suhoor%')
      .lte('starts_at', asOf)
      .gt('expires_at', asOf)
      .order('discount_percent', { ascending: false, nullsFirst: false })
      .limit(6),
    db.from('product_store_prices')
      .select('id,price,last_checked,affiliate_url,products!inner(name_en,slug,image_url),stores!inner(name)')
      .in('products.slug', kitchenSlugs)
      .eq('products.is_active', true)
      .eq('in_stock', true)
      .gte('last_checked', cutoff)
      .lte('last_checked', asOf)
      .gt('price', 0)
      .order('price')
      .limit(12),
  ])

  if (promotions.error) console.error('Ramadan offers lookup failed:', promotions.error.message)
  if (offers.error) console.error('Ramadan kitchen offers lookup failed:', offers.error.message)
  const seasonal = (promotions.data ?? []).flatMap(row => {
    const product = one(row.products)
    const href = safeUrl(row.affiliate_url)
    const price = Number(row.final_price ?? row.deal_price)
    if (!href || !row.title_en || !Number.isFinite(price) || price <= 0) return []
    return [{ id: row.id, title: row.title_en, price, href, retailer: one(row.stores)?.name || 'Retailer offer',
      note: `Listed through ${formatPriceCheck(row.expires_at)}`, image: row.image_url || product?.image_url || null, productSlug: product?.slug || null }]
  })
  const kitchenBySlug = new Map<string, Offer>()
  for (const row of offers.data ?? []) {
    const product = one(row.products)
    const href = safeUrl(row.affiliate_url)
    if (!href || !product?.slug || kitchenBySlug.has(product.slug)) continue
    kitchenBySlug.set(product.slug, {
      id: row.id, title: product.name_en || product.slug, price: Number(row.price), href,
      retailer: one(row.stores)?.name || 'Retailer', note: `Checked ${formatPriceCheck(row.last_checked)}`,
      image: product.image_url || null, productSlug: product.slug,
    })
  }
  return { seasonal, kitchen: [...kitchenBySlug.values()] }
}

function OfferGrid({ offers, locale }: { offers: Offer[]; locale: string }) {
  return <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{offers.map(offer => (
    <div key={offer.id} className="flex min-w-0 flex-col rounded-2xl border border-[#dedfd2] bg-white p-4">
      {offer.image && <div className="relative mb-3 h-28 overflow-hidden rounded-lg bg-white">
        <Image src={offer.image} fill sizes="(min-width: 1024px) 250px, 45vw" alt="" className="object-contain p-1" />
      </div>}
      <p className="text-xs font-semibold text-[#3d6658]">{offer.retailer}</p>
      <h3 className="my-1 line-clamp-2 grow text-sm font-bold text-[#102921]">{offer.title}</h3>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#173f31]">{currency.format(offer.price)}</p>
      <p className="mb-3 text-xs text-[#486058]">{offer.note}</p>
      <AffiliateLink href={offer.href} productName={offer.title} storeName={offer.retailer} className="inline-flex min-h-11 items-center justify-between gap-2 rounded-lg bg-[#17392c] px-3 text-sm font-bold text-white hover:bg-[#23523f]">
        Check retailer <ArrowRight className="size-4" aria-hidden="true" />
      </AffiliateLink>
      {offer.productSlug && <Link href={`/${locale}/product/${offer.productSlug}`} className="mt-2 text-xs font-bold text-[#245a43] hover:underline">See price history</Link>}
    </div>
  ))}</div>
}

export async function RamadanBuyingGuide({ post, locale, byline }: { post: BlogPost; locale: string; byline: string }) {
  const { seasonal, kitchen } = await getRamadanOffers()
  const url = `https://uaediscounthub.com/${locale}/blog/${post.slug}`
  const data = {
    '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.excerpt,
    image: post.featured_image, datePublished: post.published_at, dateModified: post.updated_at,
    author: { '@type': 'Organization', name: byline }, publisher: { '@type': 'Organization', name: 'UAEDiscountHub' },
  }

  return <main className="min-w-0 bg-[#f5f2e8] pb-20 text-[#182921]">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
    <ReadingProgressBar />
    <article className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="py-4 text-xs font-semibold text-[#486058]"><Link href={`/${locale}/blog`} className="hover:underline">Buying guides</Link> <span aria-hidden="true">/</span> Ramadan 2027</nav>
      <header className="overflow-hidden rounded-[26px] bg-[#102921] text-[#fcf8e9] shadow-[0_30px_75px_-52px_#19372c] md:grid md:grid-cols-[1.05fr_0.95fr]">
        <div className="p-6 sm:p-9 lg:p-12">
          <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-[#ead398]"><MoonStar className="size-4" aria-hidden="true" /> Ramadan 2027 · UAE</p>
          <h1 className="mt-3 max-w-[13ch] font-display text-[clamp(2.35rem,5.2vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.055em]">A smarter Ramadan shop</h1>
          <p className="mt-4 max-w-[43ch] text-sm leading-6 text-[#e0e7d5] sm:text-base">An in-depth guide to UAE Ramadan sales, iftar essentials and Eid gifts. Compare the total, find the offers that are live, and leave room for the things that matter to you.</p>
          <p className="mt-4 text-xs font-medium text-[#eadfb9]">{byline} · {post.reading_time_min} min read</p>
          <a href="#ramadan-deals" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#ead398] px-4 text-sm font-bold text-[#152720] hover:bg-white">See Ramadan deals <ArrowDown className="size-4" aria-hidden="true" /></a>
        </div>
        <figure className="relative m-0 min-h-52 bg-[#304739] sm:min-h-64">
          <Image src="/blog/ramadan-2027-cover.webp" alt="Golden Ramadan lantern, dates and coffee at dusk" fill className="object-cover object-[72%_center]" sizes="(min-width: 1240px) 550px, (min-width: 768px) 48vw, 100vw" priority />
          <figcaption className="absolute bottom-3 right-3 rounded-full bg-[#102921]/85 px-3 py-1.5 text-[10px] font-semibold text-white">Editorial illustration</figcaption>
        </figure>
      </header>
      <div className="mt-4 rounded-2xl border border-[#e2d4a9] bg-[#fffaf0] p-4 text-sm leading-6 text-[#4b4938]">
        <strong>Planning dates:</strong> Ramadan is expected to begin on 8 February 2027 in the UAE. Official moon sighting will confirm the start. <a href="https://gulfnews.com/preview/story/sByh9lyZ9i2F4thi5zofFjZyLm-qQzdv19iEW5HoM0u0kZPtYR9wR7CI8jo1M0ae" className="underline underline-offset-2">See the UAE forecast</a>.
      </div>

      <section id="ramadan-deals" aria-labelledby="ramadan-deals-title" className="mt-7 scroll-mt-28 rounded-[22px] border border-[#dedfd2] bg-[#fbfcf5] p-4 sm:p-6">
        <h2 id="ramadan-deals-title" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Ramadan deals watch</h2>
        <p className="mt-1 text-xs leading-5 text-[#486058]">As an Amazon Associate I earn from qualifying purchases. Retailer buttons may be affiliate links.</p>
        {seasonal.length ? <OfferGrid offers={seasonal} locale={locale} /> : <p className="mt-3 text-sm text-[#486058]">No confirmed, active Ramadan offers are listed in our catalog yet. This section shows them as they go live.</p>}
        {kitchen.length > 0 && <>
          <h3 className="mt-6 font-display text-xl font-semibold tracking-tight">Kitchen offers available to check today</h3>
          <p className="mt-1 text-xs text-[#486058]">Current tracked offers for useful kitchen products. These are everyday prices unless a retailer marks them as Ramadan promotions.</p>
          <OfferGrid offers={kitchen} locale={locale} />
          <p className="mt-3 text-xs text-[#486058]">Prices and availability can change. The Amazon.ae price and availability at checkout apply to your purchase.</p>
        </>}
        <Link href={`/${locale}/deals`} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-[#9aac92] px-4 text-sm font-bold text-[#245a43] hover:bg-[#e8eddf]">Browse all UAE deals <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </section>

      <section aria-labelledby="surprises-title" className="mt-6 rounded-[22px] bg-[#17392c] p-5 text-[#fcf8e9] sm:p-7">
        <h2 id="surprises-title" className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight"><Gift className="size-5 text-[#ead398]" aria-hidden="true" /> Three small shopping surprises</h2>
        <div className="mt-3 grid gap-2 md:grid-cols-3">
          {shortcuts.map(({ title, detail }) => <details key={title} className="group rounded-xl border border-white/20 bg-white/[0.045] p-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">{title}<ChevronDown className="size-4 shrink-0 transition group-open:rotate-180" aria-hidden="true" /></summary>
            <p className="mt-2 text-xs leading-5 text-[#e0e7d5]">{detail}</p>
          </details>)}
        </div>
      </section>
      <figure className="relative mx-0 my-6 aspect-[2/1] overflow-hidden rounded-[22px] bg-[#304739]">
        <Image src="/blog/ramadan-2027-basket.webp" alt="Lentils, dates, lemons and an unmarked shopping notebook on a Ramadan table" fill sizes="(min-width: 1240px) 1180px, 96vw" className="object-cover" />
      </figure>
      <section className="mx-auto max-w-[900px] rounded-[22px] border border-[#dedfd2] bg-white p-5 sm:p-9">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#486058]"><CalendarDays className="size-4" aria-hidden="true" /> 2027 shopping planner</div>
        <div className="prose max-w-none prose-headings:font-display prose-headings:text-[#102921] prose-headings:tracking-tight prose-p:leading-7 prose-p:text-[#324a40] prose-li:text-[#324a40] prose-a:text-[#245a43]" dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(post.content) }} />
        <ShareBar url={url} title={post.title} />
      </section>
    </article>
  </main>
}
