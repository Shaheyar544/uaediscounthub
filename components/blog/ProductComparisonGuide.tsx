import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, CircleCheck, Clock3, Package } from 'lucide-react'
import { AffiliateLink } from '@/components/common/AffiliateLink'
import { ReadingProgressBar } from '@/components/blog/ReadingProgressBar'
import { ShareBar } from '@/components/blog/ShareBar'
import { sanitizeRichHtml } from '@/lib/sanitize-html'
import { createClient } from '@/utils/supabase/server'
import type { BlogPost } from '@/types/blog'

import { GUIDE_PRICE_DATE, type ComparisonGuide, type GuideOffer } from '@/lib/comparison-guides'
import { formatPriceCheck, PRICE_STALE_AFTER_MS } from '@/lib/price-checks'

const aed = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 2 })
const date = new Intl.DateTimeFormat('en-AE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' })

type RetailLink = { affiliate_url: string | null; price: number; last_checked: string | null; in_stock: boolean }
function amazonLink(offer: GuideOffer, links: RetailLink[] | undefined) {
  const tagged = links?.find(row => isAmazonOffer(offer, row) && new URL(row.affiliate_url!).searchParams.has('tag'))
  if (tagged?.affiliate_url) return tagged.affiliate_url
  const url = new URL(`https://www.amazon.ae/dp/${offer.asin}`)
  if (process.env.AMAZON_PARTNER_TAG) url.searchParams.set('tag', process.env.AMAZON_PARTNER_TAG)
  return url.href
}

function isAmazonOffer(offer: GuideOffer, row: RetailLink) {
  if (!row.affiliate_url) return false
  try {
    const url = new URL(row.affiliate_url)
    return url.protocol === 'https:' && ['www.amazon.ae', 'amazon.ae'].includes(url.hostname) && url.pathname.split('/').includes(offer.asin)
  } catch { return false }
}

export async function ProductComparisonGuide({ post, locale, byline, guide }: {
  post: BlogPost; locale: string; byline: string; guide: ComparisonGuide
}) {
  const db = await createClient()
  const { data: products, error: catalogError } = await db.from('products')
    .select('id, slug, image_url, product_store_prices(affiliate_url, price, last_checked, in_stock)')
    .eq('is_active', true)
    .in('slug', guide.offers.map(offer => offer.slug))
  if (catalogError) console.error('Comparison guide catalog lookup failed:', catalogError.message)
  const now = Date.now()
  const offers = guide.offers.map(offer => {
    const product = products?.find(item => item.slug === offer.slug)
    const affiliateUrl = amazonLink(offer, product?.product_store_prices)
    const recent = product?.product_store_prices.find(row => {
      const checked = Date.parse(row.last_checked ?? '')
      return isAmazonOffer(offer, row) && row.in_stock && Number(row.price) > 0
        && checked <= now && now - checked < PRICE_STALE_AFTER_MS
    })
    const price = offer.reference ? { ...offer.reference, checkedAt: null } : recent ? {
      price: Number(recent.price), retailer: 'Amazon UAE', url: affiliateUrl, checkedAt: recent.last_checked, note: undefined,
    } : null
    return { ...offer, product, affiliateUrl, price }
  })
  const priced = offers.flatMap(offer => offer.price ? [{ ...offer, price: offer.price }] : [])
  const maxPrice = Math.max(0, ...priced.map(offer => offer.price.price))
  const priceGap = priced.length === 2 ? Math.abs(priced[0].price.price - priced[1].price.price) : null
  const hasReference = offers.some(offer => offer.reference)
  const cover = (guide.useCover ?? Boolean(guide.cover)) ? (post.featured_image || guide.cover) : undefined
  const canonical = `https://uaediscounthub.com/${locale}/blog/${post.slug}`
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    image: post.featured_image,
    datePublished: post.published_at,
    dateModified: post.updated_at,
    author: { '@type': post.author ? 'Person' : 'Organization', name: byline },
    publisher: { '@type': 'Organization', name: 'UAEDiscountHub' },
  }
  const body = sanitizeRichHtml(post.content)

  return (
    <main className="min-w-0 bg-[#f5f8fc] pb-20 text-[#111d1a]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <ReadingProgressBar />
      <article className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 py-4 text-xs font-semibold text-[#415a75] sm:py-5">
          <Link href={`/${locale}/blog`} className="hover:underline">Buying guides</Link>
          <span aria-hidden="true">/</span>
          <span>{guide.category}</span>
        </nav>

        <header className="overflow-hidden rounded-[24px] bg-[#0e2138] text-[#fafcff] shadow-[0_30px_75px_-52px_#123967] md:grid md:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
            <p className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-[#bedfff]">
              <Package className="size-4" aria-hidden="true" /> UAE buying guide
            </p>
            <h1 className="max-w-[16ch] font-display text-[clamp(2.3rem,5.1vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.055em]">
              {guide.title}
            </h1>
            <p className="mt-4 max-w-[44ch] text-sm leading-6 text-[#d5e5f6] sm:text-base">
              {guide.intro}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#bedfff]">
              <strong className="text-[#fafcff]">{byline}</strong>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" aria-hidden="true" />{post.reading_time_min} min read</span>
            </div>
            <a href="#compare-cookers" className="mt-6 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-[#d7ebff] px-4 py-2.5 text-sm font-bold text-[#14344f] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              Compare prices and specs <ArrowDown className="size-4" aria-hidden="true" />
            </a>
          </div>
          {cover ? (
            <figure className="relative m-0 min-h-52 bg-[#234363] sm:min-h-64">
              <Image src={cover} alt={guide.coverAlt || guide.title} fill sizes="(min-width: 1240px) 530px, (min-width: 768px) 45vw, 100vw" className="object-cover" priority unoptimized />
            </figure>
          ) : (
            <div className="grid grid-cols-2 content-center gap-3 bg-[#e8f2ff] p-4 sm:p-7">
              {offers.map(offer => <a key={offer.slug} href={offer.affiliateUrl} target="_blank" rel="sponsored nofollow noopener" aria-label={"View " + offer.name + " on Amazon UAE"}
                className="group relative grid aspect-square min-w-0 place-items-center overflow-hidden rounded-[18px] bg-white shadow-sm transition hover:-translate-y-1">
                {offer.product?.image_url ? <Image src={offer.product.image_url} alt={offer.name} fill className="object-contain p-3 transition group-hover:scale-105" sizes="(min-width: 768px) 230px, 45vw" /> : <Package className="size-9 text-[#779181]" aria-hidden="true" />}
              </a>)}
            </div>
          )}
        </header>

        <section id="compare-cookers" aria-labelledby="compare-cookers-title" className="mt-6 scroll-mt-28 sm:mt-9">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 id="compare-cookers-title" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Compare the two products</h2>
            <p className="text-xs text-[#415a75]">{hasReference ? 'UAE retailer price checks' : 'Latest tracked Amazon UAE offers'}</p>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-[#415a75]">As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links. The prices below are from the retailers named on each card.</p>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            {offers.map((offer, index) => {
              const { product: p, affiliateUrl, price } = offer
              return <section key={offer.slug} data-cooker={offer.asin} className={`flex min-w-0 flex-col rounded-[20px] border p-4 sm:p-5 ${index === 0 ? 'border-[#b0d0f5] bg-[#f0f7ff]' : 'border-[#dce6f3] bg-white'}`}>
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <a href={affiliateUrl} target="_blank" rel="sponsored nofollow noopener" aria-label={`View ${offer.name} on Amazon UAE`} className="relative grid size-[88px] shrink-0 place-items-center overflow-hidden rounded-[13px] bg-white sm:size-[112px]">
                    {p?.image_url ? <Image src={p.image_url} alt={offer.name} fill sizes="112px" className="object-contain p-2" /> : <Package className="size-10 text-[#779181]" aria-hidden="true" />}
                  </a>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#285b8f]">{offer.pick}</p>
                    <h3 className="mt-1 font-display text-xl font-semibold leading-tight tracking-tight text-[#0e2138] sm:text-[1.45rem]">{offer.name}</h3>
                    <p className="mt-1 text-xs font-medium text-[#415a75]">{offer.capacity} · {offer.model}</p>
                  </div>
                </div>
                <p className="mt-3 grow text-[13px] leading-5 text-[#32506e]">{offer.summary}</p>
                <div className="my-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-t border-[#dae6f5] pt-3">
                  {price ? <>
                    <p className="font-display text-[1.7rem] font-semibold leading-tight text-[#0e2138] tabular-nums">AED {aed.format(price.price)}</p>
                    <a href={price.url} target="_blank" rel={offer.reference ? "noopener" : "sponsored nofollow noopener"} className="text-xs font-semibold text-[#415a75] underline underline-offset-2">{price.retailer} listing</a>
                    {price.checkedAt && <time dateTime={price.checkedAt} className="w-full text-[11px] text-[#415a75]">{formatPriceCheck(price.checkedAt)}</time>}
                    {offer.reference && <time dateTime={offer.reference.checkedOn || GUIDE_PRICE_DATE} className="w-full text-[11px] text-[#415a75]">Checked {date.format(new Date(offer.reference.checkedOn || GUIDE_PRICE_DATE))}</time>}
                    {price.note && <span className="w-full text-[11px] text-[#415a75]">{price.note}</span>}
                  </> : <span className="text-sm font-semibold text-[#415a75]">Check retailer for a current price</span>}
                </div>
                <AffiliateLink href={affiliateUrl} productId={p?.id} productName={offer.name} storeName="Amazon UAE"
                  className="inline-flex min-h-11 items-center justify-between gap-2 rounded-[11px] bg-[#153a66] px-3.5 py-2.5 text-sm font-bold text-white transition hover:bg-[#22578b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#153a66]">
                  Check price on Amazon UAE <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                </AffiliateLink>
                <Link href={`/${locale}/product/${offer.slug}`} className="mt-2.5 inline-flex w-fit items-center gap-1 text-xs font-bold text-[#235687] hover:underline">
                  See product &amp; price history <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </section>
            })}
          </div>
        </section>

        <section aria-labelledby="price-comparison-title" className="mt-4 rounded-[20px] border border-[#dbe6f2] bg-[#fafcff] p-4 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <h2 id="price-comparison-title" className="font-display text-xl font-semibold tracking-tight">Price comparison</h2>
            {priceGap !== null && <p className="text-xs font-semibold text-[#415a75]">AED {aed.format(priceGap)} between the listed prices</p>}
          </div>
          <ul className="mt-3 space-y-3">
            {priced.map((offer, index) => <li key={offer.slug}>
              <div className="mb-1 flex justify-between gap-2 text-xs font-semibold">
                <span>{offer.shortName}</span><span className="tabular-nums">AED {aed.format(offer.price.price)}</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#e5edf7]" aria-hidden="true">
                <div className={`h-full rounded-full ${index === 0 ? 'bg-[#2876ca]' : 'bg-[#153a66]'}`} style={{ width: `${100 * offer.price.price / maxPrice}%` }} />
              </div>
            </li>)}
          </ul>
          {!priced.length && <p className="text-sm text-[#415a75]">No fresh price readings are available. Check the retailer links above.</p>}
          <p className="mt-3 text-xs leading-relaxed text-[#415a75]">{hasReference ? "Reference prices are from the named UAE listings. Check each seller for availability and the current price." : "Prices and availability reflect the time shown and may change. The price and availability on Amazon.ae at checkout apply."}</p>
        </section>

        <section id="cooker-specifications" aria-labelledby="cooker-specifications-title" className="mt-7 scroll-mt-28 sm:mt-9">
          <h2 id="cooker-specifications-title" className="mb-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">What you get with each model</h2>
          <div className="overflow-hidden rounded-[20px] border border-[#dae5f2] bg-white">
            <table className="w-full table-fixed border-collapse text-left text-[12px] leading-snug sm:text-sm">
              <thead className="bg-[#153a66] text-white">
                <tr>
                  <th scope="col" className="w-[26%] px-2.5 py-3 sm:px-4">Feature</th>
                  {offers.map(offer => <th key={offer.slug} scope="col" className="px-2.5 py-3 sm:px-4">{offer.shortName}</th>)}
                </tr>
              </thead>
              <tbody>{guide.specs.map(({ title, values }) => <tr key={title} className="border-t border-[#e6edf7] even:bg-[#f6f9fe]">
                <th scope="row" className="break-words px-2.5 py-3 font-semibold text-[#173855] sm:px-4">{title}</th>
                {values.map((value, index) => <td key={index} className="break-words px-2.5 py-3 text-[#36516d] sm:px-4">{value}</td>)}
              </tr>)}</tbody>
            </table>
          </div>
        </section>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_290px]">
          <div className="min-w-0 rounded-[20px] border border-[#dae5f2] bg-white p-5 sm:p-8">
            <div className="prose max-w-none prose-p:leading-7 prose-p:text-[#314b67] prose-headings:font-display prose-headings:tracking-tight prose-headings:text-[#0e2138] prose-h2:text-2xl prose-a:text-[#235687] prose-strong:text-[#0e2138]" dangerouslySetInnerHTML={{ __html: body }} />
            <ShareBar url={canonical} title={post.title} />
          </div>
          <aside aria-labelledby="cooker-verdict" className="rounded-[20px] bg-[#153a66] p-5 text-[#f9faef] lg:sticky lg:top-28">
            <CircleCheck className="mb-2 size-6 text-[#daeab7]" aria-hidden="true" />
            <h2 id="cooker-verdict" className="font-display text-xl font-semibold">Which one would we buy?</h2>
            <p className="mt-2 text-sm leading-6 text-[#d8e8f9]">{guide.verdict}</p>
            <div className="mt-4 border-t border-white/20 pt-3">
              <Link href={`/${locale}/deals`} className="inline-flex items-center gap-1 text-xs font-semibold text-[#d9edff] hover:underline"><BookOpen className="size-4" aria-hidden="true" /> Browse more UAE deals <ArrowRight className="size-3.5" aria-hidden="true" /></Link>
            </div>
          </aside>
        </div>
      </article>
    </main>
  )
}
