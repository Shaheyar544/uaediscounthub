'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowUpRight, Edit3, Plus, Search } from 'lucide-react'

interface Post {
  id: string
  slug: string
  locale: string
  title: string
  excerpt: string | null
  status: string
  featured_image: string | null
  updated_at: string
  author?: { display_name: string | null }
  category?: { name: string; color: string } | null
}

const field = 'min-h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground'

export default function BlogClient({ locale, initialPosts, initialStats }: {
  locale: string
  initialPosts: Post[]
  initialStats: { totalPosts: number; publishedPosts: number; drafts: number }
}) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const categories = [...new Set(initialPosts.map(post => post.category?.name).filter(Boolean))].sort()
  const term = search.trim().toLowerCase()
  const posts = initialPosts.filter(post =>
    (!status || post.status === status) && (!category || post.category?.name === category)
    && (!term || `${post.title} ${post.slug}`.toLowerCase().includes(term)))

  return <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="font-display text-3xl font-semibold tracking-tight">Blog posts</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage your articles, covers, and shopping guides.</p></div>
      <Link href={`/${locale}/admin/blog/new`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground">
        <Plus className="size-4" aria-hidden="true" /> New post
      </Link>
    </header>
    <dl className="grid grid-cols-3 gap-2 sm:gap-3">
      {[['Total', initialStats.totalPosts], ['Published', initialStats.publishedPosts], ['Drafts', initialStats.drafts]].map(([label, count]) => (
        <div key={label} className="rounded-xl border border-border bg-card p-3 sm:p-4">
          <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
          <dd className="mt-1 font-display text-2xl font-semibold tabular-nums">{count}</dd>
        </div>
      ))}
    </dl>
    <section className="overflow-hidden rounded-2xl border border-border bg-card" aria-label="Article inventory">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
        <label className="relative min-w-[190px] flex-1">
          <span className="sr-only">Search posts</span><Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
          <input className={`${field} w-full pl-9`} value={search} onChange={event => setSearch(event.target.value)} placeholder="Search title or slug" />
        </label>
        <select aria-label="Filter by publication status" className={field} value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="archived">Archived</option>
        </select>
        <select aria-label="Filter by article category" className={field} value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">All categories</option>{categories.map(name => name && <option key={name}>{name}</option>)}
        </select>
        <p aria-live="polite" className="ml-auto text-xs text-muted-foreground">{posts.length} {posts.length === 1 ? 'post' : 'posts'}</p>
      </div>
      {posts.length ? <ul className="divide-y divide-border">{posts.map(post => (
        <li key={post.id} className="flex flex-wrap items-center gap-3 px-4 py-4">
          <Link href={`/${locale}/admin/blog/${post.id}/edit`} className="group flex min-w-[220px] flex-1 items-center gap-3">
            <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">{post.featured_image && <img alt="" src={post.featured_image} className="size-full object-cover" loading="lazy" />}</span>
            <span className="min-w-0">
              <span className="line-clamp-2 text-sm font-bold text-foreground group-hover:text-primary">{post.title}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{post.category?.name || 'Uncategorized'} · {post.author?.display_name || 'Editorial'} · {post.locale.toUpperCase()}</span>
            </span>
          </Link>
          <span className={`rounded-full px-2 py-1 text-xs font-semibold capitalize ${post.status === 'published' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-secondary text-muted-foreground'}`}>{post.status}</span>
          <div className="ml-auto flex items-center gap-1">
            {post.status === 'published' && <a href={`/${post.locale}/blog/${post.slug}`} target="_blank" rel="noreferrer" aria-label={`View ${post.title}`} className="grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-secondary"><ArrowUpRight className="size-4" aria-hidden="true" /></a>}
            <Link href={`/${locale}/admin/blog/${post.id}/edit`} aria-label={`Edit ${post.title}`} className="grid size-10 place-items-center rounded-lg text-primary hover:bg-primary/10"><Edit3 className="size-4" aria-hidden="true" /></Link>
          </div>
        </li>
      ))}</ul> : <p className="p-8 text-center text-sm text-muted-foreground">No articles match those filters.</p>}
    </section>
  </div>
}
