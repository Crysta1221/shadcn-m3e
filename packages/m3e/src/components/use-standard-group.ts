import * as React from "react"

/** Compose ButtonGroupDefaults.ExpandedRatio */
const EXPANDED_RATIO = 0.15

/**
 * M3 Expressive standard button group: the pressed button grows by 15% of its
 * width and its neighbours give that room back (split between two neighbours
 * when the pressed one sits in the middle), on the fast spatial spring
 * (`transition-shape`). Mirrors Compose's ButtonGroup and matraic/m3e.
 *
 * Lock widths only during a press and its return transition. At rest the
 * browser handles label, font and layout changes without observers. The
 * pressed state is the `data-press` attribute set by <Ripple>.
 */
export function useStandardGroup(
  ref: React.RefObject<HTMLElement | null>,
  enabled: boolean
) {
  React.useEffect(() => {
    const group = ref.current
    if (!group || !enabled) return undefined
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    const widths = new Map<
      HTMLElement,
      { base: number; width: string; shrink: string }
    >()

    const restore = () => {
      for (const [el, { width, shrink }] of widths) {
        el.style.width = width
        el.style.flexShrink = shrink
      }
      widths.clear()
    }

    let revision = 0
    const layout = () => {
      const current = ++revision
      const items = Array.from(group.children).filter(
        (el): el is HTMLElement => el instanceof HTMLElement
      )
      if (reduced.matches || items.length < 2) return restore()
      if (widths.size !== items.length || items.some((el) => !widths.has(el)))
        restore()
      const index = items.findIndex((el) => el.hasAttribute("data-press"))
      if (!widths.size) {
        if (index < 0) return
        for (const el of items) {
          widths.set(el, {
            base: el.getBoundingClientRect().width,
            width: el.style.width,
            shrink: el.style.flexShrink,
          })
        }
        for (const [el, { base }] of widths) {
          el.style.width = `${base}px`
          el.style.flexShrink = "0"
        }
        // Establish numeric starting widths before applying the spring.
        group.getBoundingClientRect()
      }

      const extra = (widths.get(items[index])?.base ?? 0) * EXPANDED_RATIO
      const share = index > 0 && index < items.length - 1 ? extra / 2 : extra
      items.forEach((el, i) => {
        const delta =
          i === index ? extra : Math.abs(i - index) === 1 ? -share : 0
        el.style.width = `${widths.get(el)!.base + delta}px`
      })
      if (index >= 0) return

      const transitions = items
        .flatMap((el) => el.getAnimations())
        .filter(
          (a) => a instanceof CSSTransition && a.transitionProperty === "width"
        )
      void Promise.allSettled(transitions.map((a) => a.finished)).then(() => {
        if (revision === current) restore()
      })
    }

    const observer = new MutationObserver(layout)
    observer.observe(group, {
      childList: true,
      subtree: true,
      attributeFilter: ["data-press"],
    })
    reduced.addEventListener("change", layout)
    layout()
    return () => {
      revision++
      observer.disconnect()
      reduced.removeEventListener("change", layout)
      restore()
    }
  }, [ref, enabled])
}
