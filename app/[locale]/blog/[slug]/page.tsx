import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import { ProductComparisonGuide } from '@/components/blog/ProductComparisonGuide'
import { RamadanBuyingGuide } from '@/components/blog/RamadanBuyingGuide'
import { EditorialArticle, type RelatedArticle } from '@/components/blog/EditorialArticle'
import { defaultBlogPresentation, splitBlogContent } from '@/lib/blog-presentation'
import type { BlogPost } from '@/types/blog'
import type { Metadata } from 'next'

type PageProps = { params: Promise<{ slug: string; locale: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, locale } = await params
  const supabase = await createClient()
  const { data: post } = await supabase.from('blog_posts')
    .select('title,excerpt,seo_title,seo_description,seo_keywords,featured_image,og_image,published_at,canonical_url')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle()

  if (!post) return {}
  const title = post.seo_title || `${post.title} | UAEDiscountHub`
  const description = post.seo_description || post.excerpt
  const image = post.og_image || post.featured_image
  return {
    title, description, keywords: post.seo_keywords,
    openGraph: { title, description, images: image ? [image] : undefined, type: 'article', publishedTime: post.published_at },
    twitter: { card: 'summary_large_image', title, description, images: image ? [image] : undefined },
    alternates: { canonical: post.canonical_url || `https://uaediscounthub.com/${locale}/blog/${slug}` },
  }
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug, locale } = await params
  const supabase = await createClient()
  const { data: article } = await supabase.from('blog_posts')
    .select('*, category:category_id(*)')
    .eq('slug', slug).eq('status', 'published').single()
  if (!article) notFound()

  const author = article.author_id
    ? (await supabase.from('profiles').select('display_name,bio,avatar_url,social_links,role').eq('id', article.author_id).maybeSingle()).data
    : null
  const content = splitBlogContent(article.content)
  const post: BlogPost = { ...article, content: content.html, author: author ?? undefined }
  const byline = post.author?.display_name || 'UAEDiscountHub Editorial'
  const layout = content.presentation ?? defaultBlogPresentation(post.slug)
  await supabase.rpc('increment_view_count', { post_id: post.id })

  if (layout.kind === 'comparison') return <ProductComparisonGuide post={post} locale={locale} byline={byline} guide={layout.guide} />
  if (layout.kind === 'ramadan') return <RamadanBuyingGuide post={post} locale={locale} byline={byline} layout={layout} />

  let query = supabase.from('blog_posts')
    .select('id,slug,title,excerpt,featured_image,reading_time_min')
    .eq('status', 'published').eq('locale', post.locale).neq('id', post.id)
    .order('published_at', { ascending: false }).limit(3)
  if (post.category_id) query = query.eq('category_id', post.category_id)
  const { data } = await query
  const related: RelatedArticle[] = data ?? []
  return <EditorialArticle post={post} locale={locale} byline={byline} layout={layout} related={related} />
}
