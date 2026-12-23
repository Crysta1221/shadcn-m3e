import * as React from "react"

/** Compose ButtonGroupDefaults.ExpandedRatio */
const EXPANDED_RATIO = 0.15

/**
 * M3 Expressive standard button group: the pressed button grows by 15% of its
 * width and its neighbours give that room back (split between two neighbours
 * when the pressed one sits in the middle), on the fast spatial spring
 * (`transition-shape`). Mirrors Compose's ButtonGroup and matraic/m3e.
 *
 * Only the temporary flex basis belongs to the group. React can change an
 * item's width or shrink policy even during a press. On release, animate
 * to that latest layout before handing sizing back to the browser.
 */
export function useStandardGroup(
  ref: React.RefObject<HTMLElement | null>,
  enabled: boolean
) {
  React.useEffect(() => {
    const group = ref.current
    if (!group || !enabled) return undefined
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    const widths = new Map<HTMLElement, number>()
    const restore = () => {
      group.removeAttribute("data-expanding")
      for (const el of widths.keys())
        el.style.removeProperty("--m3-group-basis")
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
      const releasing = index < 0
      if (!widths.size && releasing) return
      if (!widths.size || releasing) {
        const measure = () =>
          items.map((el) => el.getBoundingClientRect().width)
        const start = measure()
        // Measure the current resting layout on release. React may have
        // changed a width, label or shrink policy while the group was pressed.
        if (releasing) group.removeAttribute("data-expanding")
        const rest = releasing ? measure() : start
        group.setAttribute("data-expanding", "")
        items.forEach((el, i) => {
          widths.set(el, rest[i])
          el.style.setProperty("--m3-group-basis", `${start[i]}px`)
        })
        // Establish numeric starting widths before applying the spring.
        group.getBoundingClientRect()
      }

      const extra = (widths.get(items[index]) ?? 0) * EXPANDED_RATIO
      const share = index > 0 && index < items.length - 1 ? extra / 2 : extra
      items.forEach((el, i) => {
        const delta =
          i === index ? extra : Math.abs(i - index) === 1 ? -share : 0
        el.style.setProperty("--m3-group-basis", `${widths.get(el)! + delta}px`)
      })
      if (!releasing) return

      const transitions = items
        .flatMap((el) => el.getAnimations())
        .filter(
          (a) =>
            a instanceof CSSTransition && a.transitionProperty === "flex-basis"
        )
      void Promise.allSettled(transitions.map((a) => a.finished)).then(() => {
        if (revision === current) restore()
      })
    }

    const observer = new MutationObserver((records) => {
      // Ripple nodes inside a button must not restart its return spring.
      if (
        records.some(({ type, target }) =>
          type === "childList" ? target === group : target.parentNode === group
        )
      )
        layout()
    })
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
