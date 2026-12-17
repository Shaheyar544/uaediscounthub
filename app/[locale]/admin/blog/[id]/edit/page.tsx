import React from 'react'
import { requireAdmin } from '@/utils/auth/require-admin'
import { createAdminClient } from '@/utils/supabase/admin'
import { PostEditor } from '@/components/admin/blog/PostEditor'
import { notFound } from 'next/navigation'

/**
 * Admin: Edit Blog Post Page
 */
export default async function AdminEditPostPage(props: { params: Promise<{ id: string, locale: string }> }) {
  const { id } = await props.params
  await requireAdmin()
  const supabase = createAdminClient()

  // Fetch the post
  const { data: post, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('id', id)
    .single()

  if (!post || error) {
    notFound()
  }

  // Fetch categories for the selector
  const { data: categories } = await supabase
    .from('blog_categories')
    .select('*')
    .order('name')

  return (
    <PostEditor initialPost={post} categories={categories || []} />
  )
}
