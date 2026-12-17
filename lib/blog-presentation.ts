import { getComparisonGuide, type ComparisonGuide, type GuideOffer } from '@/lib/comparison-guides'

type EditorialLayout = {
  kind: 'editorial'
  kicker?: string
  takeaway?: string
  coverAlt?: string
}

type ComparisonLayout = {
  kind: 'comparison'
  guide: ComparisonGuide
}

type SeasonalLayout = {
  kind: 'ramadan'
  kicker?: string
  headline?: string
  intro?: string
  notice?: string
  noticeUrl?: string
  coverAlt?: string
  secondaryImage?: string
  tips: { title: string; detail: string }[]
}

export type BlogPresentation = EditorialLayout | ComparisonLayout | SeasonalLayout
export const RAMADAN_BLOG_SLUG = 'ultimate-guide-ramadan-sales-2025'
const PREFIX = '<!--uaedh-presentation-v1:'

export function defaultBlogPresentation(slug?: string | null): BlogPresentation {
  const guide = slug ? getComparisonGuide(slug) : undefined
  if (guide) return { kind: 'comparison', guide }
  if (slug === RAMADAN_BLOG_SLUG) {
    return {
      kind: 'ramadan',
      kicker: 'Ramadan 2027 · UAE',
      headline: 'A smarter Ramadan shop',
      intro: 'An in-depth guide to UAE Ramadan sales, iftar essentials and Eid gifts. Compare the total, find the offers that are live, and leave room for what matters to you.',
      notice: 'Ramadan is expected to begin on 8 February 2027 in the UAE. Official moon sighting will confirm the start.',
      noticeUrl: 'https://gulfnews.com/uae/when-will-ramadan-2027-begin-uae-astronomers-share-latest-moon-sighting-forecasts-1.500705567',
      coverAlt: 'Golden Ramadan lantern, dates and coffee at dusk',
      secondaryImage: '/blog/ramadan-2027-basket.webp',
      tips: [
        { title: 'Break the bulk-pack illusion', detail: 'Divide the final shelf price by the usable weight or number of portions. Compare both in AED per kilo before adding either to your basket.' },
        { title: 'Try the no-coupon checkout', detail: 'Compare the discounted basket with a smaller order or a cheaper seller. A higher minimum spend can erase the saving.' },
        { title: 'Give your future self one free evening', detail: 'Double a recipe you already cook and freeze a second portion. Pick an appliance only if it solves a job you repeat.' },
      ],
    }
  }
  return { kind: 'editorial' }
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function shortText(value: unknown, max = 1000) {
  return typeof value === 'string' && value.length <= max ? value.trim() : ''
}

function safeLink(value: unknown) {
  const link = shortText(value, 1500)
  if (/^\/(?![\/\\])/.test(link) && !link.includes('\\')) return link
  try {
    return new URL(link).protocol === 'https:' ? link : ''
  } catch {
    return ''
  }
}

function parseOffer(value: unknown): GuideOffer | null {
  if (!record(value)) return null
  const slug = shortText(value.slug, 220)
  const asin = shortText(value.asin, 10).toUpperCase()
  const name = shortText(value.name, 160)
  if (!name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !/^[A-Z0-9]{10}$/.test(asin)) return null
  const offer: GuideOffer = {
    slug, asin, name,
    shortName: shortText(value.shortName, 100) || name,
    model: shortText(value.model, 120),
    capacity: shortText(value.capacity, 100),
    pick: shortText(value.pick, 100),
    summary: shortText(value.summary, 400),
  }
  if (record(value.reference)) {
    const { price } = value.reference
    const url = safeLink(value.reference.url)
    const retailer = shortText(value.reference.retailer, 100)
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0 || !url.startsWith('https://') || !retailer) return null
    const checkedOn = shortText(value.reference.checkedOn, 10)
    if (checkedOn && (!/^\d{4}-\d{2}-\d{2}$/.test(checkedOn) || !Number.isFinite(Date.parse(checkedOn)))) return null
    offer.reference = { price, url, retailer, checkedOn: checkedOn || undefined, note: shortText(value.reference.note, 200) }
  }
  return offer
}

export function parseBlogPresentation(value: unknown): BlogPresentation | null {
  if (!record(value)) return null
  if (value.kind === 'editorial') {
    return { kind: 'editorial', kicker: shortText(value.kicker, 100), takeaway: shortText(value.takeaway), coverAlt: shortText(value.coverAlt, 250) }
  }
  if (value.kind === 'ramadan') {
    const tips = Array.isArray(value.tips) ? value.tips.slice(0, 6).flatMap(tip => {
      if (!record(tip)) return []
      const title = shortText(tip.title, 100)
      const detail = shortText(tip.detail, 500)
      return title && detail ? [{ title, detail }] : []
    }) : []
    return {
      kind: 'ramadan', kicker: shortText(value.kicker, 100), headline: shortText(value.headline, 150),
      intro: shortText(value.intro), notice: shortText(value.notice), noticeUrl: safeLink(value.noticeUrl),
      coverAlt: shortText(value.coverAlt, 250), secondaryImage: safeLink(value.secondaryImage), tips,
    }
  }
  if (value.kind === 'comparison' && record(value.guide)) {
    const { guide } = value
    if (!Array.isArray(guide.offers) || guide.offers.length !== 2 || !Array.isArray(guide.specs)) return null
    const [first, second] = guide.offers.map(parseOffer)
    const title = shortText(guide.title, 180)
    if (!first || !second || !title) return null
    const specs = guide.specs.slice(0, 12).flatMap(row => {
      if (!record(row) || !Array.isArray(row.values) || row.values.length !== 2) return []
      const title = shortText(row.title, 100)
      const values: [string, string] = [shortText(row.values[0], 250), shortText(row.values[1], 250)]
      return title && values.every(Boolean) ? [{ title, values }] : []
    })
    return { kind: 'comparison', guide: {
      title, category: shortText(guide.category, 100), intro: shortText(guide.intro), verdict: shortText(guide.verdict),
      cover: safeLink(guide.cover) || undefined, coverAlt: shortText(guide.coverAlt, 250),
      useCover: typeof guide.useCover === 'boolean' ? guide.useCover : undefined, offers: [first, second], specs,
    } }
  }
  return null
}

// Keep editor settings separate from rendered HTML while using the existing CMS content field.
export function splitBlogContent(content?: string | null): { html: string; presentation: BlogPresentation | null } {
  const html = content ?? ''
  if (!html.startsWith(PREFIX)) return { html, presentation: null }
  const end = html.indexOf('-->', PREFIX.length)
  if (end < 0) return { html, presentation: null }
  const rest = html.slice(end + 3).trimStart()
  try {
    const encoded = html.slice(PREFIX.length, end)
    const presentation = encoded.length <= 50_000 ? parseBlogPresentation(JSON.parse(decodeURIComponent(encoded))) : null
    return { html: rest, presentation }
  } catch {
    return { html: rest, presentation: null }
  }
}

export function joinBlogContent(html: string, presentation: BlogPresentation) {
  return `${PREFIX}${encodeURIComponent(JSON.stringify(presentation))}-->\n${html}`
}
