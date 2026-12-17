"use client"

import { Activity, ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Minus, ScanLine } from 'lucide-react'
import { useId, useState, type PointerEvent } from 'react'
import { formatPriceCheck, PRICE_STALE_AFTER_MS } from '@/lib/price-checks'
import type { PriceMonth } from '@/lib/monthly-prices'

interface PricePoint {
  price: number
  recorded_at: string
}

interface PriceHistoryChartProps {
  history: PricePoint[]
  store?: string | null
  month: PriceMonth
}

const priceFormat = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 2 })
const percentFormat = new Intl.NumberFormat('en-AE', { maximumFractionDigits: 1 })
const dateFormat = new Intl.DateTimeFormat('en-AE', { day: 'numeric', month: 'short', timeZone: 'Asia/Dubai' })
const monthFormat = new Intl.DateTimeFormat('en-AE', { month: 'long', year: 'numeric', timeZone: 'Asia/Dubai' })
const AXIS_TICKS = [24, 72, 120, 168]
const PLOT_WIDTH = 720

export function PriceHistoryChart({ history, store, month }: PriceHistoryChartProps) {
  const id = useId()
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  const monthStart = Date.parse(month.start)
  const monthEnd = Date.parse(month.end)
  const monthLabel = monthFormat.format(monthStart)
  const observations = history
    .map(({ price, recorded_at }) => ({ price, date: Date.parse(recorded_at), recorded_at }))
    .filter(({ price, date }) => Number.isFinite(price) && price > 0 && date >= monthStart && date < monthEnd)
    .sort((a, b) => a.date - b.date)
  const first = observations[0]
  const last = observations.at(-1)

  if (!first || !last) {
    return (
      <section aria-labelledby={`${id}-title`} className="my-10 rounded-3xl border border-slate-800 bg-[#0c1729] p-6 text-white">
        <div className="flex items-center gap-3">
          <Activity className="size-6 text-cyan-300" aria-hidden="true" />
          <div>
            <h3 id={`${id}-title`} className="font-display text-xl font-semibold">Monthly price history</h3>
            <p className="mt-1 text-sm text-slate-300">No prices recorded for {monthLabel} yet.</p>
          </div>
        </div>
      </section>
    )
  }

  const lowestIndex = observations.reduce((index, point, i) => point.price < observations[index].price ? i : index, 0)
  const lowest = observations[lowestIndex]
  const low = lowest.price
  const high = Math.max(...observations.map(point => point.price))
  const padding = high === low ? Math.max(0.01, high * 0.015) : (high - low) * 0.12
  const axisMin = Math.max(0, low - padding)
  const axisMax = high + padding
  const stale = Date.parse(month.asOf) - last.date > PRICE_STALE_AFTER_MS
  const points = observations.map((point, index) => ({
    x: 8 + ((point.date - monthStart) / (monthEnd - monthStart)) * (PLOT_WIDTH - 16),
    y: 168 - ((point.price - axisMin) / (axisMax - axisMin)) * 144,
    startsSegment: index === 0 || point.date - observations[index - 1].date > PRICE_STALE_AFTER_MS,
  }))
  const segments: (typeof points)[] = []
  for (const point of points) {
    if (point.startsSegment) segments.push([])
    segments[segments.length - 1].push(point)
  }

  const lastIndex = observations.length - 1
  const activeIndex = Math.min(hoverIndex ?? selectedIndex ?? lastIndex, lastIndex)
  const active = observations[activeIndex]
  const activePoint = points[activeIndex]
  const delta = (last.price - first.price) / first.price * 100
  const trend = delta < 0 ? 'down' : delta > 0 ? 'up' : 'flat'
  const TrendIcon = delta < 0 ? ArrowDownRight : delta > 0 ? ArrowUpRight : Minus
  const magnitude = Math.abs(delta) < 0.1 ? '<0.1%' : `${percentFormat.format(Math.abs(delta))}%`
  const trendLabel = delta === 0 ? 'At opening price' : `${magnitude} ${trend} since opening`
  const insight = observations.length === 1
    ? 'This is the first recorded price this month. A second reading will show how it has moved.'
    : last.price === low
      ? low === high ? 'Every recorded price this month has been the same.' : 'The latest price matches the lowest recorded price this month.'
      : `The latest price is AED ${priceFormat.format(last.price - low)} above this month’s recorded low.`

  function selectNearest(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width) return
    const cursor = (event.clientX - rect.left) / rect.width * PLOT_WIDTH
    const nearest = points.reduce((best, point, index) =>
      Math.abs(cursor - point.x) < Math.abs(cursor - points[best].x) ? index : best, 0)
    if (event.type === 'pointerdown' && Math.abs(cursor - points[nearest].x) < 24) {
      setSelectedIndex(nearest)
    } else {
      setHoverIndex(Math.abs(cursor - points[nearest].x) < 24 ? nearest : null)
    }
  }

  function stepReading(step: number) {
    setHoverIndex(null)
    setSelectedIndex(Math.max(0, Math.min(lastIndex, activeIndex + step)))
  }

  return (
    <section aria-labelledby={`${id}-title`} className="price-history-card my-10 overflow-hidden rounded-[28px] border border-[#263955] bg-[#0b1526] text-slate-100 shadow-[0_28px_65px_-40px_#091833]">
      <div className="bg-[radial-gradient(ellipse_at_88%_0%,#1b3c61_0%,transparent_52%)] p-4 sm:p-7">
        <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-cyan-200">
              <ScanLine className="size-4" aria-hidden="true" />
              Price intelligence
            </div>
            <h3 id={`${id}-title`} className="mt-1 font-display text-[1.6rem] font-semibold leading-tight tracking-tight text-white sm:text-[1.9rem]">Monthly price history</h3>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              {monthLabel} <span aria-hidden="true">·</span> {store || 'Retailer unrecorded'}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#081220]/45 px-4 py-2.5">
            <p className="text-[11px] font-medium text-slate-300">Latest recorded price</p>
            <p className="mt-0.5 font-display text-[1.75rem] font-semibold leading-tight text-white tabular-nums">
              <span className="mr-1.5 text-xs font-medium text-slate-300">AED</span>{priceFormat.format(last.price)}
            </p>
            {observations.length > 1 && (
              <p className={`mt-1 flex items-center gap-1 text-[11px] font-medium ${trend === 'down' ? 'text-emerald-300' : trend === 'up' ? 'text-amber-200' : 'text-slate-300'}`}>
                <TrendIcon className="size-3.5" aria-hidden="true" />{trendLabel}
              </p>
            )}
          </div>
        </header>

        <div className="mt-5 rounded-2xl border border-white/10 bg-[#081220]/70 p-3 sm:mt-6 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <output aria-live={hoverIndex === null ? 'polite' : 'off'} className="min-w-0 text-xs text-slate-300">
              <strong className="mr-2 text-sm font-semibold text-white tabular-nums">AED {priceFormat.format(active.price)}</strong>
              <time dateTime={active.recorded_at}>{formatPriceCheck(active.recorded_at)}</time>
            </output>
            {observations.length > 1 && (
              <div className="flex items-center gap-1 text-xs tabular-nums text-slate-300">
                <button type="button" aria-label="Previous price reading" onClick={() => stepReading(-1)} disabled={activeIndex === 0}
                  className="grid size-9 place-items-center rounded-lg border border-white/10 text-white outline-offset-2 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-35">
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <span className="min-w-11 text-center">{activeIndex + 1}/{observations.length}</span>
                <button type="button" aria-label="Next price reading" onClick={() => stepReading(1)} disabled={activeIndex === lastIndex}
                  className="grid size-9 place-items-center rounded-lg border border-white/10 text-white outline-offset-2 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-35">
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 sm:gap-x-3">
            <svg viewBox="0 0 720 192" preserveAspectRatio="none" role="img"
              aria-label={`AED price history for ${monthLabel}. Lowest: AED ${priceFormat.format(low)} on ${dateFormat.format(lowest.date)}.`}
              className="h-40 w-full cursor-crosshair sm:h-[12.5rem]"
              onPointerMove={selectNearest} onPointerDown={selectNearest} onPointerLeave={() => setHoverIndex(null)}>
              <defs>
                <linearGradient id={`${id}-line`}><stop offset="0%" stopColor="#70e8ff" /><stop offset="100%" stopColor="#8695ff" /></linearGradient>
                <linearGradient id={`${id}-area`} x2="0" y2="100%"><stop offset="0%" stopColor="#60d8ff" stopOpacity=".25" /><stop offset="100%" stopColor="#60d8ff" stopOpacity="0" /></linearGradient>
              </defs>
              {AXIS_TICKS.map(y => <line key={y} x1="8" x2="712" y1={y} y2={y} stroke="#2b4059" strokeDasharray="3 6" vectorEffect="non-scaling-stroke" />)}
              {segments.map(segment => {
                const line = segment.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x},${y}`).join(' ')
                return <g key={line}>
                  {segment.length > 1 && <path d={`${line} L${segment.at(-1)?.x},168 L${segment[0].x},168 Z`} fill={`url(#${id}-area)`} />}
                  <path d={line} fill="none" stroke={`url(#${id}-line)`} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </g>
              })}
              <line x1={activePoint.x} x2={activePoint.x} y1="12" y2="176" stroke="#819bbb" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
              {points.map(({ x, y }, index) => (
                <line key={index} x1={x} x2={x} y1={y} y2={y + 0.01} stroke={index === lowestIndex ? '#5ee6a9' : '#a4eaff'}
                  strokeWidth={index === lowestIndex ? 9 : index === activeIndex ? 7 : 3}
                  strokeLinecap="round" vectorEffect="non-scaling-stroke">
                  <title>{`${formatPriceCheck(observations[index].recorded_at)} · AED ${priceFormat.format(observations[index].price)}`}</title>
                </line>
              ))}
            </svg>
            <div aria-hidden="true" className="relative min-w-9 text-right text-[10px] tabular-nums text-slate-300">
              {AXIS_TICKS.map(y => (
                <span key={y} className="absolute right-0 -translate-y-1/2" style={{ top: `${y / 192 * 100}%` }}>
                  {priceFormat.format(axisMin + (168 - y) / 144 * (axisMax - axisMin))}
                </span>
              ))}
            </div>
            <div className="mt-1 flex justify-between pl-1 pr-1 text-[10px] font-medium text-slate-300">
              <time dateTime={month.start}>{dateFormat.format(monthStart)}</time>
              <span aria-hidden="true">{dateFormat.format(monthStart + (monthEnd - monthStart) / 2)}</span>
              <time dateTime={new Date(monthEnd - 1).toISOString()}>{dateFormat.format(monthEnd - 1)}</time>
            </div>
            <span className="mt-1 text-right text-[10px] font-medium text-slate-300">AED</span>
          </div>
        </div>

        <dl className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-3">
          {[
            { label: 'Opening price', point: first, low: false },
            { label: 'Monthly low', point: lowest, low: true },
            { label: 'Latest price', point: last, low: false },
          ].map(({ label, point, low: highlighted }) => (
            <div key={label} className={`min-w-0 rounded-xl border px-2.5 py-2.5 sm:px-4 ${highlighted ? 'border-emerald-300/25 bg-emerald-400/10' : 'border-white/10 bg-white/[0.035]'}`}>
              <dt className={`text-[11px] font-semibold sm:text-xs ${highlighted ? 'text-emerald-200' : 'text-slate-300'}`}>{label}</dt>
              <dd className={`mt-1 font-display text-sm font-semibold tabular-nums sm:text-xl ${highlighted ? 'text-emerald-200' : 'text-white'}`}>AED {priceFormat.format(point.price)}</dd>
              <dd className="text-[11px] text-slate-300"><time dateTime={point.recorded_at}>{dateFormat.format(point.date)}</time></dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 rounded-xl border border-cyan-200/15 bg-cyan-300/[0.055] p-3.5 sm:flex sm:items-start sm:gap-3">
          <Activity className="mr-1 inline-block size-4 text-cyan-200 sm:mr-0 sm:mt-0.5 sm:shrink-0" aria-hidden="true" />
          <div className="inline text-xs leading-relaxed text-slate-200 sm:block sm:text-sm">
            <strong className="mr-1 text-cyan-100">Price insight.</strong>{insight}
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              Last checked <time dateTime={last.recorded_at}>{formatPriceCheck(last.recorded_at)}</time>.
              {stale && ' This reading is over 24 hours old.'}
              {segments.length > 1 && ' Breaks in the line mark more than 24 hours between readings.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
