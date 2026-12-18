'use client'

import { useState } from 'react'
import { ImageIcon, ZoomIn, ZoomOut } from 'lucide-react'
import { resolveMediaUrl } from '@/lib/media'

interface ProductGalleryProps {
  images: string[]
  productName: string
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const validImages = images
    .map(img => resolveMediaUrl(img))
    .filter(Boolean) as string[]
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isZoomed, setIsZoomed]           = useState(false)
  const [zoomPos, setZoomPos]             = useState({ x: 50, y: 50 })
  const [failedImage, setFailedImage] = useState<string>()
  const activeImage = validImages[selectedIndex] || validImages[0]

  return (
    <div className="rounded-[22px] border border-border bg-secondary/45 p-2.5 sm:p-4">
      <div className="relative overflow-hidden rounded-[16px] bg-white">
        <div
          className="grid aspect-[4/3] min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden p-4 sm:aspect-[5/4] sm:p-9"
          onMouseMove={(event) => {
            if (!isZoomed) return
            const rect = event.currentTarget.getBoundingClientRect()
            setZoomPos({
              x: ((event.clientX - rect.left) / rect.width) * 100,
              y: ((event.clientY - rect.top) / rect.height) * 100,
            })
          }}
        >
          {activeImage && failedImage !== activeImage ? (
            <img
              src={activeImage}
              alt={productName}
              className="size-full min-h-0 object-contain transition-transform duration-200 motion-reduce:transition-none"
              style={isZoomed ? { transform: 'scale(2)', transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` } : undefined}
              onError={() => setFailedImage(activeImage)}
              draggable={false}
            />
          ) : (
            <div className="grid gap-2 justify-items-center text-sm text-slate-600">
              <ImageIcon className="size-7" aria-hidden="true" />
              Image unavailable
            </div>
          )}
        </div>
        {validImages.length > 1 && (
          <span className="pointer-events-none absolute end-3 top-3 rounded-full bg-[#eef3f8] px-3 py-1.5 text-xs font-semibold tabular-nums text-[#203957]">
            {selectedIndex + 1} / {validImages.length}
          </span>
        )}
        {activeImage && failedImage !== activeImage && (
          <button
            type="button"
            aria-label={isZoomed ? 'Zoom out' : 'Zoom in'}
            aria-pressed={isZoomed}
            onClick={() => { setIsZoomed(!isZoomed); setZoomPos({ x: 50, y: 50 }) }}
            className="absolute bottom-3 end-3 grid size-11 place-items-center rounded-full border border-[#dce5f0] bg-white text-[#183555] shadow-sm hover:bg-[#eef4fb] focus-visible:outline-2 focus-visible:outline-primary"
          >
            {isZoomed ? <ZoomOut className="size-4" /> : <ZoomIn className="size-4" />}
          </button>
        )}
      </div>

      {validImages.length > 1 && (
        <div className="mt-2.5 flex gap-2 overflow-x-auto p-1 [scrollbar-width:thin] sm:mt-3">
          {validImages.map((img, i) => (
            <button
              key={`${img}-${i}`}
              type="button"
              aria-label={`Show product photo ${i + 1}`}
              aria-pressed={selectedIndex === i}
              onClick={() => { setSelectedIndex(i); setIsZoomed(false) }}
              className={`size-12 shrink-0 rounded-xl border bg-white p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:size-[60px] ${
                selectedIndex === i
                  ? 'border-[#2664a4] ring-1 ring-[#2664a4]'
                  : 'border-[#dce5f0] hover:border-[#688aaf]'
              }`}
            >
              <img
                src={img}
                alt=""
                className="size-full object-contain"
              />
            </button>
          ))}
        </div>
      )}

    </div>
  )
}
