import * as React from "react"

/** Compose ButtonGroupDefaults.ExpandedRatio */
const EXPANDED_RATIO = 0.15

// A numeric basis uses the item's sizing box, but the ratio uses its full width.
function outerWidth(el: HTMLElement, width: number) {
  const style = getComputedStyle(el)
  if (style.boxSizing !== "content-box") return width
  return (
    width +
    Number.parseFloat(style.paddingLeft) +
    Number.parseFloat(style.paddingRight) +
    Number.parseFloat(style.borderLeftWidth) +
    Number.parseFloat(style.borderRightWidth)
  )
}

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
    let sized: HTMLElement[] = []
    let revision = 0
    let frame = 0
    const restore = () => {
      group.removeAttribute("data-expanding")
      for (const el of sized) el.style.removeProperty("--m3-group-basis")
      sized = []
    }

    const animate = (items: HTMLElement[], index: number, current: number) => {
      // Preserve the current frame on interruption, but calculate the new
      // target from untransformed, resting widths (including fractional px).
      const measure = () =>
        items.map((el) => Number.parseFloat(getComputedStyle(el).width))
      const start = measure()
      if (sized.length) group.removeAttribute("data-expanding")
      const rest = sized.length ? measure() : start
      sized = items
      const extra =
        index < 0 ? 0 : outerWidth(items[index], rest[index]) * EXPANDED_RATIO
      group.setAttribute("data-expanding", "")
      items.forEach((el, i) => {
        el.style.setProperty("--m3-group-basis", `${start[i]}px`)
      })
      // Establish numeric starting widths before applying the spring.
      group.getBoundingClientRect()

      const share = index > 0 && index < items.length - 1 ? extra / 2 : extra
      items.forEach((el, i) => {
        const delta =
          i === index ? extra : Math.abs(i - index) === 1 ? -share : 0
        el.style.setProperty("--m3-group-basis", `${rest[i] + delta}px`)
      })
      if (index >= 0) return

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

    const layout = () => {
      const current = ++revision
      cancelAnimationFrame(frame)
      const items = Array.from(group.children).filter(
        (el): el is HTMLElement => el instanceof HTMLElement
      )
      if (reduced.matches || items.length < 2) return restore()
      if (
        sized.length &&
        (sized.length !== items.length ||
          sized.some((el, i) => el !== items[i]))
      )
        restore()
      const index = items.findIndex((el) => el.hasAttribute("data-press"))
      if (index >= 0) return animate(items, index, current)
      if (!sized.length) return
      // Ripple clears data-press on pointerup, before click can change the label.
      frame = requestAnimationFrame(() => {
        if (revision === current) animate(items, index, current)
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
      cancelAnimationFrame(frame)
      observer.disconnect()
      reduced.removeEventListener("change", layout)
      restore()
    }
  }, [ref, enabled])
}
