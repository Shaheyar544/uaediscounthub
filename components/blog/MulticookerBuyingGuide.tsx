import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, CircleCheck, Clock3, CookingPot } from 'lucide-react'
import { AffiliateLink } from '@/components/common/AffiliateLink'
import { ReadingProgressBar } from '@/components/blog/ReadingProgressBar'
import { ShareBar } from '@/components/blog/ShareBar'
import { sanitizeRichHtml } from '@/lib/sanitize-html'
import { createClient } from '@/utils/supabase/server'
import type { BlogPost } from '@/types/blog'

export const MULTICOOKER_GUIDE_SLUG = 'nutricook-smart-pot-eko-vs-instant-pot-duo-6-uae'

const offers = [
  {
    name: 'Nutricook Smart Pot Eko',
    shortName: 'Nutricook Eko',
    slug: 'nutricook-smart-pot-eko-1000-watts',
    asin: 'B083JFGQ25',
    model: 'NC-SPEK6',
    capacity: '6 L',
    pick: 'Best value',
    summary: 'For weeknight dal, rice and batch cooking on a tighter budget.',
    price: 269,
    source: 'Nutricook UAE',
    sourceUrl: 'https://nutricookworld.com/products/eko',
  },
  {
    name: 'Instant Pot Duo 6',
    shortName: 'Instant Pot Duo 6',
    slug: 'instant-pot-duo6-1000w-7in1-smart',
    asin: 'B08496LTD5',
    model: 'INP-112-0027-01',
    capacity: '5.7 L',
    pick: 'Best for Duo recipes',
    summary: 'For cooks who already use Duo recipes or want its yogurt setting.',
    price: 499,
    source: 'Crate & Barrel UAE',
    sourceUrl: 'https://www.crateandbarrel.me/en-ae/product/instantpot-duo-electric-pot-cooker-6qt57l/INP-112-0027-01_CNB',
  },
] as const

const priceChecked = '2026-12-18'
const priceGap = offers[1].price - offers[0].price
const aed = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 2 })
const date = new Intl.DateTimeFormat('en-AE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' })

type RetailLink = { affiliate_url: string | null }
type Offer = (typeof offers)[number]

function amazonLink(offer: Offer, links: RetailLink[] | undefined) {
  for (const { affiliate_url } of links ?? []) {
    if (!affiliate_url) continue
    try {
      const url = new URL(affiliate_url)
      if (url.protocol === 'https:' && ['www.amazon.ae', 'amazon.ae'].includes(url.hostname)
        && url.pathname.split('/').includes(offer.asin) && url.searchParams.get('tag')) return url.href
    } catch {
      continue
    }
  }
  const url = new URL(`https://www.amazon.ae/dp/${offer.asin}`)
  if (process.env.AMAZON_PARTNER_TAG) url.searchParams.set('tag', process.env.AMAZON_PARTNER_TAG)
  return url.href
}

const specs = [
  { title: 'Capacity', values: ['6 L', '5.7 L'] },
  { title: 'Power & pot', values: ['1,000 W · stainless steel', '1,000 W · stainless steel'] },
  { title: 'Everyday modes', values: ['Pressure cook, sauté, steam, slow cook and rice', 'Pressure cook, sauté, steam, slow cook and rice'] },
  { title: 'Standout', values: ['Dedicated bean/lentil and biryani programs', 'Dedicated yogurt mode and Duo recipe compatibility'] },
  { title: 'Warranty to check', values: ['2 years listed by Nutricook', '12 months on the tracked UAE listing'] },
]

export async function MulticookerBuyingGuide({ post, locale, byline }: { post: BlogPost; locale: string; byline: string }) {
  const db = await createClient()
  const { data: products, error: catalogError } = await db.from('products')
    .select('id, slug, image_url, product_store_prices(affiliate_url)')
    .eq('is_active', true)
    .in('slug', offers.map(offer => offer.slug))
  if (catalogError) console.error('Multicooker guide catalog lookup failed:', catalogError.message)

  const canonical = `https://uaediscounthub.com/${locale}/blog/${post.slug}`
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    image: 'https://uaediscounthub.com/blog/multicooker-weeknight.webp',
    datePublished: post.published_at,
    dateModified: post.updated_at,
    author: { '@type': post.author ? 'Person' : 'Organization', name: byline },
    publisher: { '@type': 'Organization', name: 'UAEDiscountHub' },
  }
  const body = sanitizeRichHtml(post.content)

  return (
    <main className="min-w-0 bg-[#f6f4ee] pb-20 text-[#111d1a]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <ReadingProgressBar />
      <article className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 py-4 text-xs font-semibold text-[#486058] sm:py-5">
          <Link href={`/${locale}/blog`} className="hover:underline">Buying guides</Link>
          <span aria-hidden="true">/</span>
          <span>Multicookers</span>
        </nav>

        <header className="overflow-hidden rounded-[24px] bg-[#102921] text-[#fcf9ed] shadow-[0_30px_75px_-52px_#19372c] md:grid md:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
            <p className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-[#d3e6be]">
              <CookingPot className="size-4" aria-hidden="true" /> UAE buying guide
            </p>
            <h1 className="max-w-[16ch] font-display text-[clamp(2.3rem,5.1vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.055em]">
              Nutricook Eko vs Instant Pot Duo 6
            </h1>
            <p className="mt-4 max-w-[44ch] text-sm leading-6 text-[#dbe5d3] sm:text-base">
              A 6-litre value pick and a familiar 5.7-litre favourite. Here’s what your money buys and which one fits the way you cook.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#d3e6be]">
              <strong className="text-[#fcf9ed]">{byline}</strong>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" aria-hidden="true" />{post.reading_time_min} min read</span>
            </div>
            <a href="#compare-cookers" className="mt-6 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-[#dcebb9] px-4 py-2.5 text-sm font-bold text-[#142b20] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              Compare prices and specs <ArrowDown className="size-4" aria-hidden="true" />
            </a>
          </div>
          <figure className="relative m-0 min-h-52 bg-[#304739] sm:min-h-64">
            <Image src="/blog/multicooker-weeknight.webp" alt="A bowl of rice and chickpeas on a kitchen counter" fill
              sizes="(min-width: 1240px) 530px, (min-width: 768px) 45vw, 100vw" className="object-cover" priority />
            <figcaption className="absolute bottom-3 right-3 rounded-full bg-[#102921]/85 px-3 py-1.5 text-[10px] text-white">Editorial illustration</figcaption>
          </figure>
        </header>

        <section id="compare-cookers" aria-labelledby="compare-cookers-title" className="mt-6 scroll-mt-28 sm:mt-9">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 id="compare-cookers-title" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Compare the two cookers</h2>
            <p className="text-xs text-[#486058]">UAE price check · <time dateTime={priceChecked}>{date.format(new Date(priceChecked))}</time></p>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-[#486058]">As an Amazon Associate I earn from qualifying purchases. Amazon buttons are affiliate links. The prices below are from the retailers named on each card.</p>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            {offers.map((offer, index) => {
              const p = products?.find(product => product.slug === offer.slug)
              const affiliateUrl = amazonLink(offer, p?.product_store_prices)
              return <section key={offer.slug} data-cooker={offer.asin} className={`flex min-w-0 flex-col rounded-[20px] border p-4 sm:p-5 ${index === 0 ? 'border-[#9bac78] bg-[#f3f6e6]' : 'border-[#dbdace] bg-white'}`}>
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <a href={affiliateUrl} target="_blank" rel="sponsored nofollow noopener" aria-label={`View ${offer.name} on Amazon UAE`} className="relative grid size-[88px] shrink-0 place-items-center overflow-hidden rounded-[13px] bg-white sm:size-[112px]">
                    {p?.image_url ? <Image src={p.image_url} alt={offer.name} fill sizes="112px" className="object-contain p-2" /> : <CookingPot className="size-10 text-[#779181]" aria-hidden="true" />}
                  </a>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#45633f]">{offer.pick}</p>
                    <h3 className="mt-1 font-display text-xl font-semibold leading-tight tracking-tight text-[#102921] sm:text-[1.45rem]">{offer.name}</h3>
                    <p className="mt-1 text-xs font-medium text-[#486058]">{offer.capacity} · {offer.model}</p>
                  </div>
                </div>
                <p className="mt-3 grow text-[13px] leading-5 text-[#3e544b]">{offer.summary}</p>
                <div className="my-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-t border-[#dae0ce] pt-3">
                  <p className="font-display text-[1.7rem] font-semibold leading-tight text-[#102921] tabular-nums">AED {aed.format(offer.price)}</p>
                  <a href={offer.sourceUrl} target="_blank" rel="noopener" className="text-xs font-semibold text-[#486058] underline underline-offset-2">{offer.source} listing</a>
                  {index === 1 && <span className="w-full text-[11px] text-[#486058]">Stock unconfirmed</span>}
                </div>
                <AffiliateLink href={affiliateUrl} productId={p?.id} productName={offer.name} storeName="Amazon UAE"
                  className="inline-flex min-h-11 items-center justify-between gap-2 rounded-[11px] bg-[#17392c] px-3.5 py-2.5 text-sm font-bold text-white transition hover:bg-[#23523f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17392c]">
                  Check price on Amazon UAE <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                </AffiliateLink>
                <Link href={`/${locale}/product/${offer.slug}`} className="mt-2.5 inline-flex w-fit items-center gap-1 text-xs font-bold text-[#294d3a] hover:underline">
                  See product &amp; price history <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </section>
            })}
          </div>
        </section>

        <section aria-labelledby="price-comparison-title" className="mt-4 rounded-[20px] border border-[#dfe1d3] bg-[#fffef8] p-4 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <h2 id="price-comparison-title" className="font-display text-xl font-semibold tracking-tight">Price comparison</h2>
            <p className="text-xs font-semibold text-[#486058]">AED {aed.format(priceGap)} between the listed prices</p>
          </div>
          <ul className="mt-3 space-y-3">
            {offers.map((offer, index) => <li key={offer.slug}>
              <div className="mb-1 flex justify-between gap-2 text-xs font-semibold">
                <span>{offer.shortName}</span><span className="tabular-nums">AED {aed.format(offer.price)}</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#e6eadf]" aria-hidden="true">
                <div className={`h-full rounded-full ${index === 0 ? 'bg-[#427257]' : 'bg-[#476575]'}`} style={{ width: `${100 * offer.price / offers[1].price}%` }} />
              </div>
            </li>)}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-[#486058]">Reference prices from the named UAE retailers. Checkout prices and stock may change. Amazon prices are shown on the retailer’s own page.</p>
        </section>

        <section id="cooker-specifications" aria-labelledby="cooker-specifications-title" className="mt-7 scroll-mt-28 sm:mt-9">
          <h2 id="cooker-specifications-title" className="mb-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">What you get with each model</h2>
          <div className="overflow-hidden rounded-[20px] border border-[#deded3] bg-white">
            <table className="w-full table-fixed border-collapse text-left text-[12px] leading-snug sm:text-sm">
              <thead className="bg-[#17392c] text-white">
                <tr>
                  <th scope="col" className="w-[26%] px-2.5 py-3 sm:px-4">Feature</th>
                  {offers.map(offer => <th key={offer.slug} scope="col" className="px-2.5 py-3 sm:px-4">{offer.shortName}</th>)}
                </tr>
              </thead>
              <tbody>{specs.map(({ title, values }) => <tr key={title} className="border-t border-[#e6e7dc] even:bg-[#f8f9f3]">
                <th scope="row" className="break-words px-2.5 py-3 font-semibold text-[#183328] sm:px-4">{title}</th>
                {values.map((value, index) => <td key={index} className="break-words px-2.5 py-3 text-[#385148] sm:px-4">{value}</td>)}
              </tr>)}</tbody>
            </table>
          </div>
        </section>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_290px]">
          <div className="min-w-0 rounded-[20px] border border-[#deded3] bg-white p-5 sm:p-8">
            <div className="prose max-w-none prose-p:leading-7 prose-p:text-[#324a40] prose-headings:font-display prose-headings:tracking-tight prose-headings:text-[#102921] prose-h2:text-2xl prose-a:text-[#245a43] prose-strong:text-[#102921]" dangerouslySetInnerHTML={{ __html: body }} />
            <ShareBar url={canonical} title={post.title} />
          </div>
          <aside aria-labelledby="cooker-verdict" className="rounded-[20px] bg-[#17392c] p-5 text-[#f9faef] lg:sticky lg:top-28">
            <CircleCheck className="mb-2 size-6 text-[#daeab7]" aria-hidden="true" />
            <h2 id="cooker-verdict" className="font-display text-xl font-semibold">Which one would we buy?</h2>
            <p className="mt-2 text-sm leading-6 text-[#e2ecd7]">Start with the Nutricook if it still costs less with UAE warranty coverage. Consider the Duo if you already use its recipes and the delivered prices are close.</p>
            <div className="mt-4 border-t border-white/20 pt-3">
              <Link href={`/${locale}/deals`} className="inline-flex items-center gap-1 text-xs font-semibold text-[#e6efce] hover:underline"><BookOpen className="size-4" aria-hidden="true" /> Browse more UAE deals <ArrowRight className="size-3.5" aria-hidden="true" /></Link>
            </div>
          </aside>
        </div>
      </article>
    </main>
  )
}
