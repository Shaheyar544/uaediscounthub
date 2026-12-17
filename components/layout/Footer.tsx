import Link from 'next/link'
import { ArrowUpRight, MapPin } from 'lucide-react'
import type { Locale } from '@/i18n/config'
import { createClient } from '@/utils/supabase/server'

export async function Footer({ locale }: { locale: Locale }) {
    const supabase = await createClient()
    const { data: footerPages } = await supabase
        .from('pages')
        .select('slug, title_en, title_ar, placement')
        .in('placement', ['footer_c1', 'footer_c2', 'footer_c3'])
        .eq('is_visible', true)
        .eq('status', 'published')
        .order('sort_order', { ascending: true })

    const isArabic = locale === 'ar'
    const columns = [
        {
            placement: 'footer_c1',
            title: isArabic ? 'تسوّق بذكاء' : 'Explore',
            defaults: [
                { slug: 'deals', label: isArabic ? 'العروض' : 'Deals' },
                { slug: 'coupons', label: isArabic ? 'الكوبونات' : 'Coupons' },
                { slug: 'compare', label: isArabic ? 'مقارنة المنتجات' : 'Compare products' },
                { slug: 'blog', label: isArabic ? 'أدلة الشراء' : 'Buying guides' },
            ],
        },
        {
            placement: 'footer_c2',
            title: isArabic ? 'المتاجر' : 'Stores',
            defaults: [
                { slug: 'coupons/amazon-ae', label: isArabic ? 'أمازون الإمارات' : 'Amazon UAE' },
                { slug: 'coupons/noon', label: isArabic ? 'نون' : 'Noon' },
                { slug: 'coupons/sharaf-dg', label: isArabic ? 'شرف دي جي' : 'Sharaf DG' },
            ],
        },
        {
            placement: 'footer_c3',
            title: isArabic ? 'عن الموقع' : 'Company',
            defaults: [
                { slug: 'about', label: isArabic ? 'من نحن' : 'About us' },
                { slug: 'contact', label: isArabic ? 'اتصل بنا' : 'Contact us' },
                { slug: 'privacy-policy', label: isArabic ? 'سياسة الخصوصية' : 'Privacy policy' },
            ],
        },
    ]
    const year = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Dubai' }).format()

    return (
        <footer className="border-t border-[#294360] bg-[radial-gradient(ellipse_at_top_left,#193754,#101e31_60%)] pb-20 text-[#f4f7fb] md:pb-0">
            <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
                <div className="grid gap-8 py-10 sm:gap-10 sm:py-12 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:py-14">
                    <div>
                        <Link href={`/${locale}`} className="inline-flex items-center gap-2.5 rounded-sm font-display text-[1.65rem] font-semibold leading-none tracking-[-0.04em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2d6a9]">
                            <span className="size-2 rounded-full bg-[#f2d6a9]" aria-hidden="true" />
                            UAEDiscountHub
                        </Link>
                        <p className="mt-4 max-w-[32ch] text-sm leading-6 text-[#c3d2e2]">
                            {isArabic ? 'قارن الأسعار وتابع انخفاضها واعثر على عروض من متاجر الإمارات.' : 'Compare prices, track price drops, and find offers from UAE retailers.'}
                        </p>
                        <Link href={`/${locale}/deals`} className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-full border border-[#f2d6a9]/50 px-4 text-sm font-semibold text-[#f2d6a9] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f2d6a9]">
                            {isArabic ? 'تصفّح العروض' : 'Browse deals'}
                            <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                        </Link>
                    </div>

                    <nav aria-label={isArabic ? 'روابط تذييل الموقع' : 'Footer navigation'} className="grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-3">
                        {columns.map(({ placement, title, defaults }) => {
                            const managed = (footerPages ?? []).filter(page => page.placement === placement).map(page => ({
                                slug: page.slug,
                                label: isArabic ? page.title_ar || page.title_en : page.title_en,
                            }))
                            const links = placement === 'footer_c1'
                                ? [...defaults.filter(link => !managed.some(page => page.slug === link.slug)), ...managed]
                                : managed.length ? managed : defaults
                            return (
                                <div key={placement} className="min-w-0 border-s border-[#38516c] ps-3 sm:ps-4">
                                    <h2 className="mb-3 text-xs font-bold tracking-wider text-[#f2d6a9] uppercase">{title}</h2>
                                    <ul className="space-y-1">
                                        {links.map(({ slug, label }) => (
                                            <li key={slug}>
                                                <Link href={`/${locale}/${slug}`} className="inline-flex min-h-8 items-center rounded-sm py-1 text-sm leading-snug text-[#d9e4f0] hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2d6a9]">
                                                    {label}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )
                        })}
                    </nav>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-[#38516c] py-5 text-xs text-[#c3d2e2]">
                    <p>© {year} UAEDiscountHub. {isArabic ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}</p>
                    <p className="flex items-center gap-1.5">
                        <MapPin className="size-3.5 text-[#f2d6a9]" aria-hidden="true" />
                        {isArabic ? 'دبي، الإمارات' : 'Dubai, UAE'}
                    </p>
                </div>
            </div>
        </footer>
    )
}
