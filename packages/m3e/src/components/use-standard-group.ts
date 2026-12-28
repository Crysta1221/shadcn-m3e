import * as React from "react"

/** Compose ButtonGroupDefaults.ExpandedRatio */
const EXPANDED_RATIO = 0.15

// Round up the expressive fast spatial curve's peak (1.092) for the bounds check.
const SPRING_PEAK = 1.1

function horizontalInsets(style: CSSStyleDeclaration) {
  return (
    Number.parseFloat(style.paddingLeft) +
    Number.parseFloat(style.paddingRight) +
    Number.parseFloat(style.borderLeftWidth) +
    Number.parseFloat(style.borderRightWidth)
  )
}

// Probe the actual flex item so auto keeps its content and specified size
// suggestions. Freeze the fit-content group while resolving percentages.
function measureLimit(el: HTMLElement, basis: string) {
  const group = el.parentElement!
  const width = group.style.width
  const priority = group.style.getPropertyPriority("width")
  const inline = el.style.cssText
  group.style.setProperty("width", getComputedStyle(group).width, "important")
  try {
    el.style.setProperty("flex", `0 0 ${basis}`, "important")
    return Number.parseFloat(getComputedStyle(el).width)
  } finally {
    el.style.cssText = inline
    group.style.setProperty("width", width, priority)
    // Flush the resting auto basis before establishing numeric start widths.
    group.getBoundingClientRect()
  }
}

function minWidth(el: HTMLElement) {
  const style = getComputedStyle(el)
  if (!style.minWidth.endsWith("px")) return measureLimit(el, "0px")
  // Flexbox §9.7 floors the content box at zero after min/max clamping.
  const floor = style.boxSizing === "content-box" ? 0 : horizontalInsets(style)
  return Math.max(Number.parseFloat(style.minWidth), floor)
}

function maxWidth(el: HTMLElement) {
  const limit = getComputedStyle(el).maxWidth
  if (limit === "none") return Infinity
  return limit.endsWith("px")
    ? Number.parseFloat(limit)
    : measureLimit(el, limit)
}

function pressedWidths(
  items: HTMLElement[],
  rest: number[],
  index: number,
  min: number[],
  max: number[]
) {
  // A numeric basis uses the item's sizing box, but the ratio uses its full width.
  const style = getComputedStyle(items[index])
  const outer =
    rest[index] +
    (style.boxSizing === "content-box" ? horizontalInsets(style) : 0)
  const room = (i: number) => (items[i] ? Math.max(0, rest[i] - min[i]) : 0)
  const left = room(index - 1)
  const right = room(index + 1)
  const growth = Math.max(0, max[index] - rest[index])
  const extra = Math.min(outer * EXPANDED_RATIO, left + right, growth)
  // Split evenly until one neighbour runs out, then use the other.
  const fromLeft = Math.min(left, Math.max(extra / 2, extra - right))
  const target = [...rest]
  target[index] += extra
  if (left) target[index - 1] -= fromLeft
  if (right) target[index + 1] -= extra - fromLeft
  return target
}

/**
 * M3 Expressive standard button group: the pressed button grows by up to 15% of its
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
      const min = items.map((el, i) =>
        start[i] > rest[i] || (index >= 0 && Math.abs(i - index) === 1)
          ? minWidth(el)
          : 0
      )
      const max = items.map((el, i) =>
        start[i] < rest[i] || i === index ? maxWidth(el) : Infinity
      )
      const target =
        index < 0 ? rest : pressedWidths(items, rest, index, min, max)
      const constrained = target.some((width, i) => {
        const peak = start[i] + (width - start[i]) * SPRING_PEAK
        return peak < min[i] || peak > max[i]
      })
      group.setAttribute("data-expanding", "")
      items.forEach((el, i) => {
        el.style.setProperty("--m3-group-basis", `${start[i]}px`)
      })
      // Establish numeric starting widths before applying the spring.
      group.getBoundingClientRect()

      items.forEach((el, i) => {
        el.style.setProperty("--m3-group-basis", `${target[i]}px`)
      })
      if (index >= 0 && !constrained) return

      const transitions = items
        .flatMap((el) => el.getAnimations())
        .filter(
          (a) =>
            a instanceof CSSTransition && a.transitionProperty === "flex-basis"
        )
      if (constrained) {
        // Web Animations §5.3: duplicate offsets at 1 hold the final value
        // through overshoot. Stop all bases together if one would hit a
        // size limit, including the formerly pressed button on release.
        for (const { effect } of transitions) {
          if (!(effect instanceof KeyframeEffect)) continue
          const frames = effect.getKeyframes()
          effect.setKeyframes([...frames, frames[frames.length - 1]])
        }
      }
      if (index >= 0) return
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
      // A short press keeps the original widths in flight until 75% progress.
      if (items.some((el) => el.hasAttribute("data-press-shape"))) return
      // Even a long press can release before click changes the label.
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
      attributeFilter: ["data-press", "data-press-shape"],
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
