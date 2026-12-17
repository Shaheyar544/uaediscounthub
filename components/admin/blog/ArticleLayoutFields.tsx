'use client'

import type { BlogPresentation } from '@/lib/blog-presentation'
import type { ComparisonGuide, GuideOffer } from '@/lib/comparison-guides'

const control = 'mt-1 min-h-10 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground'

const emptyOffer = (): GuideOffer => ({
  name: '', shortName: '', slug: '', asin: '', model: '', capacity: '', pick: '', summary: '',
})

export function ArticleLayoutFields({ layout, onChange }: {
  layout: BlogPresentation
  onChange: (next: BlogPresentation) => void
}) {
  const changeKind = (kind: BlogPresentation['kind']) => {
    if (layout.kind === kind) return
    onChange(kind === 'comparison'
      ? { kind, guide: { title: '', category: '', intro: '', verdict: '', offers: [emptyOffer(), emptyOffer()], specs: [] } }
      : kind === 'ramadan' ? { kind, tips: [] } : { kind })
  }

  const field = (label: string, value: string | undefined, update: (value: string) => void, long = false) => (
    <label className="block text-xs font-semibold text-foreground">
      {label}
      {long
        ? <textarea className={control} rows={3} value={value ?? ''} onChange={event => update(event.target.value)} />
        : <input className={control} value={value ?? ''} onChange={event => update(event.target.value)} />}
    </label>
  )

  if (layout.kind === 'comparison') {
    const guide = layout.guide
    const updateGuide = (next: Partial<ComparisonGuide>) => onChange({ kind: 'comparison', guide: { ...guide, ...next } })
    const updateOffer = (index: number, next: Partial<GuideOffer>) => {
      const offers = [...guide.offers] as ComparisonGuide['offers']
      offers[index] = { ...offers[index], ...next }
      updateGuide({ offers })
    }
    return <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <LayoutSelect value={layout.kind} onChange={changeKind} />
      <div className="grid gap-3 sm:grid-cols-2">
        {field('Hero headline', guide.title, title => updateGuide({ title }))}
        {field('Product category', guide.category, category => updateGuide({ category }))}
        {field('Opening summary', guide.intro, intro => updateGuide({ intro }), true)}
        {field('Buying recommendation', guide.verdict, verdict => updateGuide({ verdict }), true)}
      </div>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={guide.useCover ?? Boolean(guide.cover)} onChange={event => updateGuide({ useCover: event.target.checked })} />
        Use the Featured Image in the hero instead of the two product photos
      </label>
      {(guide.useCover ?? Boolean(guide.cover)) && field('Cover image description', guide.coverAlt, coverAlt => updateGuide({ coverAlt }))}
      <div className="grid gap-3 sm:grid-cols-2">
        {guide.offers.map((offer, index) => (
          <fieldset key={index} className="space-y-2.5 rounded-xl border border-border p-3">
            <legend className="px-1 text-sm font-bold">Product {index + 1}</legend>
            {field('Product name', offer.name, name => updateOffer(index, { name }))}
            {field('Short chart label', offer.shortName, shortName => updateOffer(index, { shortName }))}
            {field('Product slug', offer.slug, slug => updateOffer(index, { slug }))}
            {field('Amazon UAE ASIN', offer.asin, asin => updateOffer(index, { asin }))}
            {field('Model code', offer.model, model => updateOffer(index, { model }))}
            {field('Capacity or variant', offer.capacity, capacity => updateOffer(index, { capacity }))}
            {field('Best for', offer.pick, pick => updateOffer(index, { pick }))}
            {field('Product summary', offer.summary, summary => updateOffer(index, { summary }), true)}
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={Boolean(offer.reference)} onChange={event => updateOffer(index, {
                reference: event.target.checked ? { price: 0, retailer: '', url: '', checkedOn: new Date().toISOString().slice(0, 10) } : undefined,
              })} /> Use a sourced reference price instead of the latest Amazon offer
            </label>
            {offer.reference && <div className="space-y-2 border-l border-border pl-3">
              {field('Reference price in AED', offer.reference.price ? String(offer.reference.price) : '', value => updateOffer(index, { reference: { ...offer.reference!, price: Number(value) } }))}
              {field('Retailer name', offer.reference.retailer, retailer => updateOffer(index, { reference: { ...offer.reference!, retailer } }))}
              {field('Retailer listing URL', offer.reference.url, url => updateOffer(index, { reference: { ...offer.reference!, url } }))}
              {field('Date checked (YYYY-MM-DD)', offer.reference.checkedOn, checkedOn => updateOffer(index, { reference: { ...offer.reference!, checkedOn } }))}
              {field('Availability note', offer.reference.note, note => updateOffer(index, { reference: { ...offer.reference!, note } }))}
            </div>}
          </fieldset>
        ))}
      </div>
      <div className="space-y-2">
        <h3 className="text-sm font-bold">Specification table</h3>
        {guide.specs.map((row, index) => <div key={index} className="grid items-end gap-2 rounded-lg border border-border p-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          {field('Feature', row.title, title => updateGuide({ specs: guide.specs.map((item, i) => i === index ? { ...item, title } : item) }))}
          {row.values.map((value, column) => <div key={column}>{field(`Product ${column + 1}`, value, text => {
            const values: [string, string] = [...row.values]
            values[column] = text
            updateGuide({ specs: guide.specs.map((item, i) => i === index ? { ...item, values } : item) })
          })}</div>)}
          <button type="button" className="p-2 text-xs font-bold text-destructive" onClick={() => updateGuide({ specs: guide.specs.filter((_, i) => i !== index) })}>Remove</button>
        </div>)}
        <button type="button" className="rounded-lg border border-border px-3 py-2 text-xs font-bold" disabled={guide.specs.length >= 12}
          onClick={() => updateGuide({ specs: [...guide.specs, { title: '', values: ['', ''] }] })}>Add specification</button>
      </div>
    </section>
  }

  return <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
    <LayoutSelect value={layout.kind} onChange={changeKind} />
    {field('Section label', layout.kicker, kicker => onChange({ ...layout, kicker }))}
    {field('Cover image description', layout.coverAlt, coverAlt => onChange({ ...layout, coverAlt }))}
    {layout.kind === 'editorial' ? field('Key takeaway', layout.takeaway, takeaway => onChange({ ...layout, takeaway }), true) : <>
      {field('Hero headline', layout.headline, headline => onChange({ ...layout, headline }))}
      {field('Hero introduction', layout.intro, intro => onChange({ ...layout, intro }), true)}
      {field('Date or campaign notice', layout.notice, notice => onChange({ ...layout, notice }), true)}
      {field('Notice source URL', layout.noticeUrl, noticeUrl => onChange({ ...layout, noticeUrl }))}
      {field('Secondary image URL', layout.secondaryImage, secondaryImage => onChange({ ...layout, secondaryImage }))}
      {layout.tips.map((tip, index) => <div key={index} className="space-y-2 rounded-lg border border-border p-3">
        {field('Shopping tip title', tip.title, title => onChange({ ...layout, tips: layout.tips.map((item, i) => i === index ? { ...item, title } : item) }))}
        {field('Shopping tip details', tip.detail, detail => onChange({ ...layout, tips: layout.tips.map((item, i) => i === index ? { ...item, detail } : item) }), true)}
        <button type="button" className="text-xs font-bold text-destructive" onClick={() => onChange({ ...layout, tips: layout.tips.filter((_, i) => i !== index) })}>Remove tip</button>
      </div>)}
      <button type="button" disabled={layout.tips.length >= 6} className="rounded-lg border border-border px-3 py-2 text-xs font-bold"
        onClick={() => onChange({ ...layout, tips: [...layout.tips, { title: '', detail: '' }] })}>Add shopping tip</button>
    </>}
  </section>
}

function LayoutSelect({ value, onChange }: { value: BlogPresentation['kind']; onChange: (kind: BlogPresentation['kind']) => void }) {
  return <label className="block text-sm font-bold text-foreground">
    Article layout
    <select className={control} value={value} onChange={event => onChange(event.target.value as BlogPresentation['kind'])}>
      <option value="editorial">Editorial guide</option>
      <option value="comparison">Product comparison</option>
      <option value="ramadan">Ramadan and deals guide</option>
    </select>
  </label>
}
