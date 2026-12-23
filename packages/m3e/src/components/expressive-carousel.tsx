import * as React from "react"
import { cn } from "@/lib/m3e/cn"

/*
 * M3 Expressive carousel (m3.material.io/components/carousel).
 *
 *   multi-browse — large items, then a medium and a small one that hint at
 *                  what is next; items resize continuously while scrolling
 *   hero         — one large item with small items beside it
 *   uncontained  — fixed-width items that scroll to the edge
 *   full-screen  — one item fills the width and the rest snap past it
 *
 * Items are 28dp-cornered (extra large) with 8dp between; small items are
 * 40–56dp wide. Multi-browse and hero draw their items from the scroll
 * position: a native scroll container (so touch, wheel, keys and snapping all
 * work) drives a sticky layer whose items are laid out per frame. Item content
 * keeps its large size and is masked by the shrinking item, like Compose's
 * carousel.
 */
type Variant = "multi-browse" | "hero" | "uncontained" | "full-screen"

const SMALL = 56
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

type CarouselProps = React.ComponentProps<"div"> & {
  variant?: Variant
  /** preferred width of a large item, in px */
  itemWidth?: number
  height?: number
  gap?: number
}

function ExpressiveCarousel({
  variant = "multi-browse",
  itemWidth = 186,
  height = 221,
  gap = 8,
  className,
  children,
  ref,
  ...props
}: CarouselProps) {
  const items = React.Children.toArray(children)
  const count = items.length
  const rootRef = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => rootRef.current!, [])
  const nodes = React.useRef<(HTMLDivElement | null)[]>([])
  const [width, setWidth] = React.useState(0)
  const [reduced, setReduced] = React.useState(false)

  React.useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return undefined
    const motion = matchMedia("(prefers-reduced-motion: reduce)")
    const updateMotion = () => setReduced(motion.matches)
    updateMotion()
    motion.addEventListener("change", updateMotion)
    const ro = new ResizeObserver(([e]) =>
      setWidth(Math.round(e.contentRect.width))
    )
    ro.observe(el)
    setWidth(Math.round(el.getBoundingClientRect().width))
    return () => {
      ro.disconnect()
      motion.removeEventListener("change", updateMotion)
    }
  }, [])

  // keylines
  const geo = React.useMemo(() => {
    if (variant === "uncontained" || variant === "full-screen" || width === 0)
      return null
    if (variant === "hero" || width < 3 * SMALL + 2 * gap) {
      const large = count < 2 ? width : Math.max(1, width - SMALL - gap)
      return { big: 1, large, medium: SMALL, small: SMALL }
    }
    const big = Math.max(
      1,
      Math.floor((width - 1.5 * SMALL - gap) / Math.max(1, itemWidth + gap))
    )
    if (count > 0 && count <= big + 1) {
      const large = (width - (count - 1) * gap) / count
      return { big: count, large, medium: SMALL, small: SMALL }
    }
    const large = (width - 1.5 * SMALL - (big + 1) * gap) / (big + 0.5)
    return { big, large, medium: (large + SMALL) / 2, small: SMALL }
  }, [variant, width, itemWidth, gap, count])

  const step = geo ? geo.large + gap : itemWidth + gap
  // As in Compose carousel Strategy, move the focal range all the way
  // to the last item. A trailing preview must also be reachable at full size.
  const maxIndex = geo ? Math.max(0, count - geo.big) : 0
  const layout = (el: HTMLDivElement) => {
    if (!geo || reduced || step <= 0) return
    const scrollLeft = Math.abs(el.scrollLeft)
    const direction = getComputedStyle(el).direction === "rtl" ? -1 : 1
    const raw = scrollLeft / step
    const position = Math.max(
      0,
      Math.min(
        maxIndex,
        Math.abs(scrollLeft - Math.round(raw) * step) < 1
          ? Math.round(raw)
          : raw
      )
    )
    const from = Math.floor(position)
    const to = Math.min(maxIndex, from + 1)
    const widthAt = (i: number, first: number) => {
      if (i >= first && i < first + geo.big) return geo.large
      const before = i < first
      const distance = before ? first - i : i - first - geo.big + 1
      const edge = before ? first === maxIndex : first === 0
      if (distance === 1) {
        // Hero has room for one 40-56dp preview. Keep it ahead until the last snap.
        if (geo.medium === geo.small && before && !edge) return 0
        return edge || !before ? geo.medium : geo.small
      }
      if (distance === 2 && edge && geo.medium !== geo.small) return geo.small
      return 0
    }
    let x = 0
    for (let i = 0; i < count; i++) {
      const node = nodes.current[i]
      if (!node) continue
      const a = widthAt(i, from)
      const b = widthAt(i, to)
      const w = lerp(a, b, position - from)
      node.style.width = `${w}px`
      node.style.transform = `translateX(${direction * x}px)`
      node.style.visibility = w < 1 ? "hidden" : "visible"
      node.dataset.size =
        w >= geo.large - 1 ? "large" : w > geo.small + 1 ? "medium" : "small"
      // Interpolate the gaps too, so entering items don't shift the row.
      x += w + lerp(a ? gap : 0, b ? gap : 0, position - from)
    }
  }

  const scrollerRef = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    if (scrollerRef.current) layout(scrollerRef.current)
  })

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
    event.preventDefault()
    // Arrow keys move physically left/right, including on negative RTL tracks.
    event.currentTarget.scrollBy({
      left: event.key === "ArrowRight" ? step : -step,
      behavior: reduced ? "instant" : "smooth",
    })
  }

  if (variant === "uncontained" || variant === "full-screen") {
    // full-screen items take the whole track width; before the first
    // measurement 100% already puts them there
    const slide = variant === "full-screen" ? width || "100%" : itemWidth
    return (
      <div
        role="region"
        aria-roledescription="carousel"
        data-slot="carousel"
        data-variant={variant}
        ref={rootRef}
        className={cn("relative w-full", className)}
        {...props}
      >
        <div
          role="group"
          aria-label="Carousel items"
          tabIndex={0}
          className="flex snap-x snap-mandatory scrollbar-none overflow-x-auto overscroll-x-contain focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-secondary motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
          style={{ gap, height }}
        >
          {items.map((child, i) => (
            <div
              key={i}
              data-slot="carousel-item"
              className="shrink-0 snap-start overflow-hidden rounded-2xl"
              style={{ width: slide }}
            >
              {child}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      data-slot="carousel"
      data-variant={variant}
      ref={rootRef}
      className={cn("relative w-full", className)}
      {...props}
    >
      <div
        ref={scrollerRef}
        role="group"
        aria-label="Carousel items"
        tabIndex={0}
        onScroll={reduced ? undefined : (e) => layout(e.currentTarget)}
        onKeyDown={onKeyDown}
        className="grid snap-x snap-mandatory scrollbar-none overflow-x-auto overscroll-x-contain focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-secondary [&::-webkit-scrollbar]:hidden"
        style={{ height }}
      >
        {/* Keep the same snap targets so a motion change stays on the current item. */}
        <div
          aria-hidden
          className="relative [grid-area:1/1]"
          style={{ width: width + maxIndex * step, height: 1 }}
        >
          {Array.from({ length: maxIndex + 1 }, (_, i) => (
            <span
              key={i}
              className="absolute top-0 size-px snap-start"
              style={{ insetInlineStart: i * step }}
            />
          ))}
        </div>
        {/* Keep slides mounted so changing motion preferences preserves focus and drafts. */}
        <div
          className={cn(
            "[grid-area:1/1]",
            reduced ? "flex w-max" : "sticky inset-s-0 overflow-clip"
          )}
          style={reduced ? { gap, height } : { width, height }}
        >
          {items.map((child, i) => (
            <div
              key={i}
              ref={(n) => {
                nodes.current[i] = n
              }}
              data-slot="carousel-item"
              data-size={reduced ? "large" : undefined}
              className={cn(
                "overflow-hidden rounded-2xl",
                reduced ? "shrink-0" : "absolute inset-s-0 top-0"
              )}
              style={
                reduced
                  ? {
                      transform: "none",
                      visibility: "visible",
                      width: geo?.large ?? itemWidth,
                    }
                  : { height }
              }
            >
              <div
                className={cn(
                  "h-full",
                  !reduced && "absolute top-0 left-1/2 -translate-x-1/2"
                )}
                style={{ width: geo?.large ?? itemWidth }}
              >
                {child}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** a filled slide: any content works, this adds the standard container */
function CarouselSlide({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="carousel-slide"
      className={cn(
        "flex size-full flex-col justify-end bg-surface-container-highest p-4 text-on-surface",
        className
      )}
      {...props}
    />
  )
}

export { ExpressiveCarousel, CarouselSlide }
