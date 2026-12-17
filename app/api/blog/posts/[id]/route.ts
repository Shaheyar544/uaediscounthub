import { NextRequest, NextResponse } from 'next/server'
import { sanitizeRichHtml } from '@/lib/sanitize-html'
import { joinBlogContent, parseBlogPresentation, splitBlogContent } from '@/lib/blog-presentation'
import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'

/**
 * GET /api/blog/posts/[id]
 * Retrieves a single blog post by ID or Slug.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('blog_posts')
      .select('*, category:category_id(*), tags:blog_post_tags(tag:blog_tags(*))')
      .or(`id.eq.${id},slug.eq.${id}`)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Post not found' }, { status: 404 })
      }
      throw error
    }

    return NextResponse.json(data)

  } catch (error: any) {
    console.error('Fetch post error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}

/**
 * PUT /api/blog/posts/[id]
 * Updates an existing blog post. (Admin only)
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    // Check auth
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.app_metadata?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const admin = createAdminClient()
    const { status, content, presentation } = body
    const editable = [
      'title', 'subtitle', 'slug', 'excerpt', 'featured_image', 'og_image', 'status',
      'scheduled_at', 'category_id', 'reading_time_min', 'seo_title', 'seo_description',
      'seo_keywords', 'canonical_url', 'schema_type', 'is_featured', 'allow_comments', 'locale',
    ]
    const changes = Object.fromEntries(editable.filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]]))
    const { data: current, error: readError } = await admin.from('blog_posts')
      .select('content, published_at, updated_at').eq('id', id).single()
    if (readError) throw readError
    if (body.updated_at && body.updated_at !== current.updated_at) {
      return NextResponse.json({ error: 'This article changed after you opened it. Reload the editor before saving.' }, { status: 409 })
    }

    const stored = splitBlogContent(current.content)
    const layout = presentation === undefined ? stored.presentation : parseBlogPresentation(presentation)
    if (presentation !== undefined && !layout) {
      return NextResponse.json({ error: 'Check the article layout fields. Comparison articles need two valid product slugs and Amazon ASINs.' }, { status: 400 })
    }
    if (typeof content === 'string' || presentation !== undefined) {
      const sanitized = sanitizeRichHtml(typeof content === 'string' ? splitBlogContent(content).html : stored.html)
      if (!sanitized) return NextResponse.json({ error: 'Add article content before saving.' }, { status: 400 })
      changes.content = layout ? joinBlogContent(sanitized, layout) : sanitized
      if (!changes.reading_time_min) {
        changes.reading_time_min = Math.max(1, Math.ceil(sanitized.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length / 200))
      }
    }
    const now = new Date().toISOString()
    changes.updated_at = now
    if (status === 'published' && !current.published_at) changes.published_at = now

    const { data, error } = await admin
      .from('blog_posts')
      .update(changes)
      .eq('id', id)
      .eq('updated_at', current.updated_at)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data)

  } catch (error: any) {
    console.error('Update post error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}

/**
 * DELETE /api/blog/posts/[id]
 * Soft-deletes a blog post (archived) or hard deletes if requested. (Admin only)
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { searchParams } = new URL(req.url)
    const hardDelete = searchParams.get('hard') === 'true'

    // Check auth
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.app_metadata?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (hardDelete) {
      const { error } = await supabase
        .from('blog_posts')
        .delete()
        .eq('id', id)
      if (error) throw error
    } else {
      const { error } = await supabase
        .from('blog_posts')
        .update({ status: 'archived' })
        .eq('id', id)
      if (error) throw error
    }

    return NextResponse.json({ success: true })

  } catch (error: any) {
    console.error('Delete post error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
