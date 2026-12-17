import { createAdminClient } from '@/utils/supabase/admin'
import { requireAdmin } from '@/utils/auth/require-admin'
import BlogClient from './BlogClient'

export default async function Page({
  params
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  await requireAdmin()
  const admin = createAdminClient()

  const [
    { count: totalPosts },
    { count: publishedPosts },
    { count: drafts },
    { data: posts },
  ] = await Promise.all([
    admin.from('blog_posts').select('*', { count: 'exact', head: true }),
    admin.from('blog_posts').select('*', { count: 'exact', head: true }).eq('status', 'published'),
    admin.from('blog_posts').select('*', { count: 'exact', head: true }).eq('status', 'draft'),
    admin
      .from('blog_posts')
      .select('id, slug, locale, title, excerpt, status, featured_image, updated_at, author_id, category:category_id(name, color)')
      .order('updated_at', { ascending: false }),
  ])

  const authorIds = [...new Set((posts ?? []).map(post => post.author_id).filter(Boolean))]
  const authors = authorIds.length ? (await admin.from('profiles').select('id,display_name').in('id', authorIds)).data : []
  const byId = new Map((authors ?? []).map(author => [author.id, author]))
  return (
    <BlogClient
      locale={locale}
      initialPosts={(posts ?? []).map(post => ({
        ...post,
        author: byId.get(post.author_id),
        category: Array.isArray(post.category) ? post.category[0] : post.category,
      }))}
      initialStats={{
        totalPosts: totalPosts || 0,
        publishedPosts: publishedPosts || 0,
        drafts: drafts || 0,
      }}
    />
  )
}
