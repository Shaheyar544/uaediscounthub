'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ImageIcon } from 'lucide-react'

export function BlogImage({ src, alt = '', className, priority }: {
  src?: string | null
  alt?: string
  className: string
  priority?: boolean
}) {
  const [failedSource, setFailedSource] = useState<string>()

  if (!src || failedSource === src) {
    return (
      <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-[#edf3fc] text-[#7793b6]">
        <ImageIcon className="size-1/4 max-h-9 max-w-9 min-h-4 min-w-4" strokeWidth={1.5} />
      </span>
    )
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      priority={priority}
      className={className}
      onError={() => setFailedSource(src)}
    />
  )
}
