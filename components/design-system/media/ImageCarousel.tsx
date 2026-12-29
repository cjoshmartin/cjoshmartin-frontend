'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from 'react'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  useCarousel,
  type CarouselApi,
} from '@/components/ui/carousel'
import { DialogOverlay, DialogPortal } from '@/components/ui/dialog'

import { PixelIcon } from '../icons/PixelIcon.tsx'
import {
  carouselControlsHiddenClass,
  carouselFrameAspect,
  carouselFrameMaxHeight,
  carouselPosition,
  carouselSlideClass,
} from './carouselLayout.ts'
import { sameOriginImageUrl } from './imageSrc.ts'

/*
 * Image carousel (CAROUSEL, docs/carousel-spec.md): images and videos side by side that readers move through
 * one at a time with the arrows, by swiping or dragging, or with the left and right arrow keys.
 * Nothing moves on its own. Up to 3 images show at once on a column at least 900px wide, 2 from
 * 600px and 1 on phones (carouselLayout.ts). Each image shows whole in a frame of the same size,
 * its caption below. The arrows and the "1–2 / 5" counter hide when every image fits.
 *
 * Clicking an image (or Enter on it) opens it enlarged over the page: as large as the screen
 * allows, with its caption, arrows, left and right keys and a "3 / 5" counter for the carousel's
 * other images (never wider than the image's own file). Esc, the close button or a click outside the
 * image closes it; the strip then shows the image last viewed there, and focus goes to it.
 *
 * Videos (the carousel's converted MP4s) play muted and looping, but only while at least half of
 * one is on screen, so videos out of view don't play or use data. Their size is read in the
 * browser (the frame grows to fit a taller one once it loads). Enlarged, a video plays with the
 * player's controls, muted to start, so readers can unmute or scrub.
 *
 * Built on shadcn's carousel (Embla) and dialog (Base UI), components/ui. With reduced motion
 * turned on, slides jump instead of scrolling and the enlarged view doesn't fade.
 */

export interface CarouselImageItem {
  /** An image (the default). */
  kind?: 'image'
  /** Stable key (the Sanity _key). */
  key: string
  /** The image for the strip, about 800px wide. */
  src: string
  /** The image for the enlarged view, as large as the original allows (up to about 2400px). */
  largeSrc: string
  /** Width of `largeSrc` in px: the enlarged view never shows the image wider than its file. */
  largeWidth: number
  /** Size of `src` in px, for its aspect ratio. */
  width: number
  height: number
  /** Alt text: the image's accessible name, and the enlarged view's. */
  alt: string
  caption?: string
}

/** A video in the carousel: the converted MP4, played muted and looping while in view. */
export interface CarouselVideoItem {
  kind: 'video'
  /** Stable key (the Sanity _key). */
  key: string
  /** The MP4 to play. */
  src: string
  caption?: string
}

export type CarouselItem = CarouselImageItem | CarouselVideoItem

const isVideo = (item: CarouselItem): item is CarouselVideoItem => item.kind === 'video'

/** The item's accessible name: an image's alt text, a video's caption, or its place. */
function itemName(item: CarouselItem, index: number, count: number): string {
  if (isVideo(item)) return item.caption || `Video ${index + 1} of ${count}`
  return item.alt || `Image ${index + 1} of ${count}`
}

export interface ImageCarouselProps {
  /** The images and videos, in order. */
  images: CarouselItem[]
  /** Accessible name of the carousel. Default "Image carousel". */
  label?: string
}

/** Widths the enlarged image is offered at; the browser picks one for the screen. */
const LARGE_WIDTHS = [828, 1200, 1920, 3840]
/** Room the enlarged view keeps for its padding, caption, arrows and counter, px. */
const ENLARGED_CHROME = 160
/** Widths the strip's images are offered at. */
const STRIP_WIDTHS = [640, 828, 1200]

const BUTTON =
  'inline-flex size-8 items-center justify-center border border-border text-foreground hover:bg-accent disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

function subscribeReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** Whether the reader prefers reduced motion (false on the server). */
function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  )
}

function srcSet(src: string, widths: number[]): string {
  return widths.map((w) => `${sameOriginImageUrl(src, w)} ${w}w`).join(', ')
}

export function ImageCarousel({ images, label = 'Image carousel' }: ImageCarouselProps) {
  const [api, setApi] = useState<CarouselApi>()
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const reduced = usePrefersReducedMotion()
  const slides = useRef<Array<HTMLButtonElement | null>>([])
  // Each video's height / width, once the browser has read it (by key).
  const [videoAspects, setVideoAspects] = useState<Record<string, number>>({})
  const onVideoAspect = useCallback((key: string, aspect: number) => {
    setVideoAspects((known) => (known[key] === aspect ? known : { ...known, [key]: aspect }))
  }, [])
  const count = images.length
  // A video's size is unknown until it loads: until then it doesn't count toward the frame.
  const aspects = images.map((item) => (isVideo(item) ? (videoAspects[item.key] ?? Number.NaN) : item.height / item.width))
  const frameAspect = carouselFrameAspect(aspects)
  const frameMaxHeight = carouselFrameMaxHeight(aspects)

  const openAt = (i: number) => {
    setIndex(i)
    setOpen(true)
  }

  const onOpenChange = (next: boolean) => {
    setOpen(next)
    // Leave the strip showing the image last viewed in the enlarged view.
    if (!next) api?.scrollTo(index, reduced)
  }

  if (count === 0) return null

  return (
    <div className="@container" style={{ margin: 'var(--space-4) 0' }}>
      <Carousel
        setApi={setApi}
        instant={reduced}
        opts={{ align: 'start', containScroll: 'trimSnaps', inViewThreshold: 0.6 }}
        aria-label={label}
      >
        <CarouselContent className="items-start">
          {images.map((image, i) => (
            <CarouselItem key={image.key} className={carouselSlideClass(count)} aria-label={`${i + 1} of ${count}`}>
              <figure style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <button
                  ref={(el) => {
                    slides.current[i] = el
                  }}
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => openAt(i)}
                  className="block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  style={{
                    aspectRatio: `1 / ${frameAspect}`,
                    maxHeight: frameMaxHeight,
                    background: 'var(--gray-1)',
                    padding: 0,
                    border: 0,
                  }}
                >
                  {isVideo(image) ? (
                    <>
                      <InViewVideo src={image.src} onAspect={(aspect) => onVideoAspect(image.key, aspect)} />
                      <span className="sr-only">{itemName(image, i, count)}, enlarge</span>
                    </>
                  ) : (
                    <>
                      {/* A plain <img> shown whole in its frame (object-fit: contain), through the same
                          image optimizer as SiteImage; next/image would add its own sizing and wrapper. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={sameOriginImageUrl(image.src, 828)}
                        srcSet={srcSet(image.src, STRIP_WIDTHS)}
                        sizes="(min-width: 900px) 600px, 100vw"
                        alt={image.alt}
                        width={image.width}
                        height={image.height}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain', userSelect: 'none' }}
                      />
                      <span className="sr-only">, enlarge</span>
                    </>
                  )}
                </button>
                {image.caption && (
                  <figcaption style={{ fontSize: 'var(--text-caption)', color: 'var(--gray-5)', lineHeight: '22px' }}>
                    {image.caption}
                  </figcaption>
                )}
              </figure>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselControls count={count} hiddenClass={carouselControlsHiddenClass(count)} />
      </Carousel>
      <Enlarged
        images={images}
        open={open}
        index={index}
        reduced={reduced}
        onIndex={setIndex}
        onOpenChange={onOpenChange}
        returnFocus={() => slides.current[index] ?? true}
      />
    </div>
  )
}

/** Share of a strip video that has to be on screen for it to play. */
const VIDEO_IN_VIEW = 0.5

/**
 * A strip video: the whole frame (object-fit: contain), muted and looping, playing only while at
 * least VIDEO_IN_VIEW of it is on screen (scrolled into the page and into the carousel). Reports
 * its height / width once the browser knows it.
 */
function InViewVideo({ src, onAspect }: { src: string; onAspect: (aspect: number) => void }) {
  const ref = useRef<HTMLVideoElement>(null)

  const readAspect = useCallback(
    (el: HTMLVideoElement) => {
      if (el.videoWidth > 0 && el.videoHeight > 0) onAspect(el.videoHeight / el.videoWidth)
    },
    [onAspect],
  )

  useEffect(() => {
    const el = ref.current
    if (!el) return
    // The browser can read the size before React attaches onLoadedMetadata (as in MediaWrap).
    if (el.readyState >= 1) readAspect(el)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void el.play().catch(() => undefined)
        else el.pause()
      },
      { threshold: VIDEO_IN_VIEW },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [readAspect])

  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      onLoadedMetadata={(e) => readAspect(e.currentTarget)}
      style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }}
    />
  )
}

/** The arrows and the counter, under the strip on the right. Hidden where every image fits. */
function CarouselControls({ count, hiddenClass }: { count: number; hiddenClass: string }) {
  const { api, canScrollPrev, canScrollNext } = useCarousel()
  const [inView, setInView] = useState<number[]>([])

  useEffect(() => {
    if (!api) return
    const update = () => setInView(api.slidesInView())
    const frame = requestAnimationFrame(update)
    api.on('select', update).on('reInit', update).on('slidesInView', update)
    return () => {
      cancelAnimationFrame(frame)
      api.off('select', update).off('reInit', update).off('slidesInView', update)
    }
  }, [api])

  // Measured and nothing to scroll: every image fits.
  if (api && !canScrollPrev && !canScrollNext) return null
  return (
    <div
      className={`items-center justify-end gap-2 ${hiddenClass === 'hidden' ? 'hidden' : `flex ${hiddenClass}`}`}
      style={{ marginTop: 'var(--space-2)' }}
    >
      <CarouselPrevious className={BUTTON} />
      <span aria-live="polite" style={{ fontSize: 'var(--text-caption)', color: 'var(--gray-5)', minWidth: '5ch', textAlign: 'center' }}>
        {carouselPosition(inView, count)}
      </span>
      <CarouselNext className={BUTTON} />
    </div>
  )
}

interface EnlargedProps {
  images: CarouselItem[]
  open: boolean
  index: number
  reduced: boolean
  onIndex: (index: number) => void
  onOpenChange: (open: boolean) => void
  returnFocus: () => HTMLElement | true
}

/** The enlarged view: one image as large as the screen allows, over a dark backdrop. */
function Enlarged({ images, open, index, reduced, onIndex, onOpenChange, returnFocus }: EnlargedProps) {
  const image = images[index]
  const count = images.length
  const go = useCallback((to: number) => onIndex(Math.min(count - 1, Math.max(0, to))), [count, onIndex])

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      go(index - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      go(index + 1)
    }
  }

  // A click on the popup's empty space (outside the image, caption and buttons) closes it, as a
  // click on the backdrop would: the popup covers the whole screen.
  const onBackgroundClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onOpenChange(false)
  }

  if (!image) return null
  // Reduced motion: no fade (an inline style beats the animation classes).
  const still = reduced ? { animation: 'none' } : undefined
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay className="bg-black/90 supports-backdrop-filter:backdrop-blur-none" style={still} />
        <DialogPrimitive.Popup
          finalFocus={returnFocus}
          onKeyDown={onKeyDown}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 p-4 outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 sm:p-8"
          style={still}
          onClick={onBackgroundClick}
        >
          <DialogPrimitive.Title className="sr-only">{itemName(image, index, count)}</DialogPrimitive.Title>
          <DialogPrimitive.Close className={`${BUTTON} absolute top-4 right-4 bg-background`}>
            <PixelIcon name="x" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
          <figure
            style={{ margin: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, minHeight: 0, width: '100%' }}
            onClick={onBackgroundClick}
          >
            {isVideo(image) ? (
              // The video with the player's controls, muted to start (readers can unmute), as large
              // as the screen allows less room for the caption and arrows, never larger than its file.
              <video
                key={image.key}
                src={image.src}
                controls
                autoPlay
                muted
                loop
                playsInline
                aria-label={itemName(image, index, count)}
                style={{ display: 'block', maxWidth: '100%', maxHeight: `calc(100dvh - ${ENLARGED_CHROME}px)`, width: 'auto', height: 'auto' }}
              />
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- as large as the screen allows, sized by CSS */}
                <img
                  key={image.key}
                  src={sameOriginImageUrl(image.largeSrc, 1920)}
                  srcSet={srcSet(image.largeSrc, LARGE_WIDTHS)}
                  sizes={`min(100vw, ${image.largeWidth}px)`}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  style={{
                    display: 'block',
                    // As large as the screen allows (its width, and its height less room for the caption
                    // and arrows), never wider than the file; sized before the image loads.
                    width: `min(100%, calc((100dvh - ${ENLARGED_CHROME}px) * ${image.width / image.height}), ${image.largeWidth}px)`,
                    aspectRatio: `${image.width} / ${image.height}`,
                    height: 'auto',
                  }}
                />
              </>
            )}
            {image.caption && (
              <figcaption style={{ fontSize: 'var(--text-caption)', color: 'var(--gray-5)', lineHeight: '22px', textAlign: 'center' }}>
                {image.caption}
              </figcaption>
            )}
          </figure>
          {count > 1 && (
            <div className="flex items-center gap-2">
              <button type="button" className={`${BUTTON} bg-background`} disabled={index === 0} onClick={() => go(index - 1)}>
                <PixelIcon name="chevron-left" />
                <span className="sr-only">Previous image</span>
              </button>
              <span aria-live="polite" style={{ fontSize: 'var(--text-caption)', color: 'var(--gray-5)', minWidth: '5ch', textAlign: 'center' }}>
                {index + 1} / {count}
              </span>
              <button type="button" className={`${BUTTON} bg-background`} disabled={index === count - 1} onClick={() => go(index + 1)}>
                <PixelIcon name="chevron-right" />
                <span className="sr-only">Next image</span>
              </button>
            </div>
          )}
        </DialogPrimitive.Popup>
      </DialogPortal>
    </DialogPrimitive.Root>
  )
}
