import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, BookOpen, CalendarDays, Clock3 } from 'lucide-react'
import { ReadingProgressBar } from '@/components/blog/ReadingProgressBar'
import { ShareBar } from '@/components/blog/ShareBar'
import { sanitizeRichHtml } from '@/lib/sanitize-html'
import type { BlogPost } from '@/types/blog'
import type { BlogPresentation } from '@/lib/blog-presentation'

export type RelatedArticle = Pick<BlogPost, 'id' | 'slug' | 'title' | 'excerpt' | 'featured_image' | 'reading_time_min'>

const date = new Intl.DateTimeFormat('en-AE', { dateStyle: 'medium', timeZone: 'Asia/Dubai' })

export function EditorialArticle({ post, locale, byline, layout, related }: {
  post: BlogPost
  locale: string
  byline: string
  layout: Extract<BlogPresentation, { kind: 'editorial' }>
  related: RelatedArticle[]
}) {
  const canonical = `https://uaediscounthub.com/${locale}/blog/${post.slug}`
  const payload = {
    '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.excerpt,
    image: post.featured_image, datePublished: post.published_at, dateModified: post.updated_at,
    author: { '@type': post.author ? 'Person' : 'Organization', name: byline },
    publisher: { '@type': 'Organization', name: 'UAEDiscountHub' },
  }
  return <main className="min-w-0 bg-secondary/35 pb-20 text-foreground">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(payload).replace(/</g, '\\u003c') }} />
    <ReadingProgressBar />
    <article className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 py-4 text-xs font-semibold text-muted-foreground sm:py-5">
        <Link href={`/${locale}/blog`} className="hover:text-primary">Blog</Link>
        <span aria-hidden="true">/</span>
        <span>{post.category?.name ?? 'Shopping guides'}</span>
      </nav>
      <header className={`overflow-hidden rounded-[26px] border border-[#27466a] bg-[#0e2138] text-white shadow-[0_24px_60px_-42px_#0a3b73] ${post.featured_image ? 'md:grid md:grid-cols-[1.12fr_0.88fr]' : ''}`}>
        <div className="bg-[radial-gradient(ellipse_at_top_left,#1d4776_0%,transparent_76%)] p-6 sm:p-9 lg:p-11">
          <p className="flex items-center gap-2 text-sm font-semibold text-[#b1d8ff]">
            <BookOpen className="size-4" aria-hidden="true" /> {layout.kicker || post.category?.name || 'UAE shopping guide'}
          </p>
          <h1 className="mt-3 max-w-[22ch] text-pretty font-display text-[clamp(1.95rem,4.8vw,3.4rem)] font-semibold leading-[1.06] tracking-[-0.035em]">{post.title}</h1>
          {post.excerpt && <p className="mt-4 max-w-[58ch] text-sm leading-6 text-[#d5e5f6] sm:text-base">{post.excerpt}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#d5e5f6]">
            <strong className="text-white">{byline}</strong>
            {post.updated_at && <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" aria-hidden="true" />
              <time dateTime={post.updated_at}>Updated {date.format(new Date(post.updated_at))}</time>
            </span>}
            <span className="inline-flex items-center gap-1.5"><Clock3 className="size-3.5" aria-hidden="true" />{post.reading_time_min} min read</span>
          </div>
          <a href="#guide-body" className="mt-6 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-[#d7ebff] px-4 text-sm font-bold text-[#14344f] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
            Read the guide <ArrowDown className="size-4" aria-hidden="true" />
          </a>
        </div>
        {post.featured_image && <figure className="relative m-0 min-h-52 bg-[#1b3757] sm:min-h-60">
          <Image src={post.featured_image} alt={layout.coverAlt || post.title} fill sizes="(min-width:1240px) 530px,(min-width:768px) 45vw,100vw" className="object-cover" priority unoptimized />
        </figure>}
      </header>
      {layout.takeaway && <aside className="mt-4 flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-4 sm:px-6">
        <BookOpen className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-sm leading-6 text-foreground"><strong className="mr-1.5">Quick takeaway.</strong>{layout.takeaway}</p>
      </aside>}
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_290px]">
        <section id="guide-body" aria-label="Article" className="min-w-0 scroll-mt-28 rounded-[22px] border border-border bg-card p-5 sm:p-8 lg:p-10">
          <div className="prose max-w-none dark:prose-invert prose-headings:font-display prose-headings:tracking-tight prose-headings:text-foreground prose-p:leading-7 prose-a:text-primary prose-strong:text-foreground prose-img:rounded-2xl [&_table]:w-full [&_td]:break-words [&_th]:break-words"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(post.content) }} />
          <ShareBar url={canonical} title={post.title} />
        </section>
        {related.length > 0 && <aside aria-labelledby="related-guides" className="rounded-[20px] border border-border bg-card p-4 lg:sticky lg:top-28">
          <h2 id="related-guides" className="mb-2 font-display text-lg font-semibold">More guides</h2>
          <ul className="divide-y divide-border">
            {related.map(item => <li key={item.id}>
              <Link href={`/${locale}/blog/${item.slug}`} className="group flex items-center gap-3 py-3">
                {item.featured_image && <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">
                  <Image src={item.featured_image} fill alt="" sizes="48px" className="object-cover" unoptimized />
                </span>}
                <span className="line-clamp-3 min-w-0 flex-1 text-xs font-semibold text-foreground group-hover:text-primary">{item.title}</span>
                <ArrowRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
              </Link>
            </li>)}
          </ul>
        </aside>}
      </div>
    </article>
  </main>
}
