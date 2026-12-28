import * as React from "react"

import { cn } from "@/lib/m3e/cn"

/*
 * Press feedback for M3 components.
 *
 * 1. The control tracks the current interaction. A short tap can leave a
 *    button's shape animating independently of both the press and ripple.
 *
 * 2. Ripple — port of Material Web's <md-ripple> press animation (Apache-2.0,
 *    material-components/material-web ripple/internal/ripple.ts): a soft-edged
 *    circle starts at 20% of the larger side on the press and grows past the
 *    corners while travelling to the centre, 450ms on the standard easing;
 *    fades in over 105ms, out over 375ms; touches wait 150ms so scrolling
 *    never lights anything up.
 */
const MINIMUM_RIPPLE_MS = 225
const PRESS_GROW_MS = 450
const INITIAL_ORIGIN_SCALE = 0.2
const PADDING = 10
const SOFT_EDGE_MINIMUM_SIZE = 75
const SOFT_EDGE_CONTAINER_RATIO = 0.35
const TOUCH_DELAY_MS = 150
const EASING_STANDARD = "cubic-bezier(0.2, 0, 0, 1)"

type RippleProps = {
  /** turn the ripple off (the pressed state is still tracked) */
  disabled?: boolean
  className?: string
}

const disabledAttributes = ["disabled", "aria-disabled", "data-disabled"]

function isDisabled(el: HTMLElement) {
  return (
    el.matches(":disabled") ||
    el.getAttribute("aria-disabled") === "true" ||
    el.matches('[data-disabled]:not([data-disabled="false"])')
  )
}

/** the control a ripple host belongs to */
function controlOf(host: HTMLElement): HTMLElement | null {
  // Nested indicators name their owner explicitly. A disabled control can
  // have pointer-events: none at mount and still own future presses.
  return host.closest<HTMLElement>("[data-ripple-owner]") ?? host.parentElement
}

// A layout may show one active press. Outgoing ripples can overlap.
// https://m3.material.io/foundations/interaction/states/applying-states
const activePress = new WeakMap<Document, () => void>()

// Sample CSS transitions once on release. Their clocks can start later than
// pointerdown, especially when a group first has to measure its neighbours.
function shapeHold(target: HTMLElement) {
  const parent = target.parentElement
  const expanding = parent?.hasAttribute("data-expanding")
  // Button and Toggle keep data-shape even when a render prop changes the slot.
  if (!expanding && !target.hasAttribute("data-shape")) return undefined
  if (
    parent?.matches(
      '[data-slot="split-button"], [data-slot="button-group"][data-variant="connected"], [data-slot="toggle-group"][data-spacing="0"]'
    )
  )
    return undefined

  let cornerTime = Infinity
  let widthTime = Infinity
  let pending = false
  for (const animation of target.getAnimations()) {
    if (!(animation instanceof CSSTransition)) continue
    const property = animation.transitionProperty
    const elapsed = Number(animation.currentTime ?? 0)
    if (property === "flex-basis" && expanding) widthTime = elapsed
    else if (property.endsWith("-radius"))
      cornerTime = Math.min(cornerTime, elapsed)
    else continue
    pending ||= animation.pending
  }
  if (cornerTime === Infinity && widthTime === Infinity) return undefined
  const style = getComputedStyle(target)
  const remaining = (token: string, elapsed: number) => {
    if (elapsed === Infinity) return 0
    // A CSS minifier may rewrite milliseconds as fractional seconds.
    const time = style.getPropertyValue(token).trim()
    const minimum = Number.parseFloat(time) * (time.endsWith("ms") ? 1 : 1000)
    return Number.isFinite(minimum) ? minimum - elapsed : 0
  }
  const duration = Math.max(
    remaining("--m3-press-shape-min", cornerTime),
    remaining("--m3-press-width-min", widthTime)
  )
  if (duration <= 0) return undefined
  return { duration, pending }
}

// A control still owns its input when its ripple animation is turned off.
// Share the tracker if multiple ripple hosts point at the same control.
const pressTargets = new WeakMap<
  EventTarget,
  { users: number; dispose: () => void }
>()

function ownsInteraction(event: Event, target: HTMLElement) {
  for (const node of event.composedPath()) {
    if (pressTargets.has(node)) return node === target
  }
  return false
}

function trackPress(target: HTMLElement) {
  let tracker = pressTargets.get(target)
  if (!tracker) {
    tracker = { users: 0, dispose: watchPress(target) }
    pressTargets.set(target, tracker)
  }
  tracker.users++
  return () => {
    if (--tracker.users === 0) {
      pressTargets.delete(target)
      tracker.dispose()
    }
  }
}

function watchPress(target: HTMLElement) {
  const doc = target.ownerDocument
  const win = doc.defaultView ?? window
  let input: number | string | null = null
  let hold: Animation | undefined
  let reduced: MediaQueryList | undefined

  const endInput = () => {
    target.removeAttribute("data-press")
    doc.removeEventListener("pointerup", onPointerEnd, true)
    doc.removeEventListener("pointercancel", onPointerEnd, true)
    doc.removeEventListener("keyup", onKeyUp, true)
    input = null
  }
  const cancel = () => {
    if (activePress.get(doc) !== cancel) return
    activePress.delete(doc)
    if (input !== null) endInput()
    if (hold) {
      hold.onfinish = null
      hold.cancel()
      hold = undefined
    }
    target.removeAttribute("data-press-shape")
    reduced?.removeEventListener("change", cancel)
    reduced = undefined
    disabled.disconnect()
    target.removeEventListener("blur", cancel)
    win.removeEventListener("blur", cancel)
  }
  const release = () => {
    const timing = shapeHold(target)
    if (!timing) return cancel()
    reduced = win.matchMedia("(prefers-reduced-motion: reduce)")
    if (reduced.matches) return cancel()
    reduced.addEventListener("change", cancel)
    target.setAttribute("data-press-shape", "")
    endInput()
    // A targetless effect shares the CSS clock without reading every frame.
    // Pending transitions start on the next frame. For running transitions
    // count from the frame we sampled so play() doesn't add another frame.
    hold = new Animation(
      new KeyframeEffect(null, [], timing.duration),
      doc.timeline
    )
    hold.onfinish = cancel
    if (timing.pending) hold.play()
    else hold.startTime = doc.timeline.currentTime
  }
  // Disabling an unfocused control may suppress both blur and pointerup.
  const disabled = new MutationObserver(() => {
    if (isDisabled(target)) cancel()
  })
  const down = (source: number | string) => {
    activePress.get(doc)?.()
    activePress.set(doc, cancel)
    input = source
    disabled.observe(target, { attributeFilter: disabledAttributes })
    target.setAttribute("data-press", "")
    doc.addEventListener("pointerup", onPointerEnd, true)
    doc.addEventListener("pointercancel", onPointerEnd, true)
    doc.addEventListener("keyup", onKeyUp, true)
    target.addEventListener("blur", cancel)
    win.addEventListener("blur", cancel)
  }
  const onPointerDown = (e: PointerEvent) => {
    if (
      e.isPrimary &&
      e.button === 0 &&
      !isDisabled(target) &&
      ownsInteraction(e, target)
    )
      down(e.pointerId)
  }
  const onPointerEnd = (e: PointerEvent) => {
    if (input !== e.pointerId) return
    if (e.type === "pointercancel") cancel()
    else release()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== target || e.repeat || isDisabled(target)) return
    if (e.key === " " || e.key === "Enter") down(e.key)
  }
  const onKeyUp = (e: KeyboardEvent) => {
    if (input === e.key) release()
  }

  // Activation without a physical down event still gets the click ripple.
  target.addEventListener("pointerdown", onPointerDown)
  target.addEventListener("keydown", onKeyDown)
  return () => {
    cancel()
    target.removeEventListener("pointerdown", onPointerDown)
    target.removeEventListener("keydown", onKeyDown)
  }
}

/** Material Web ripple on `target`, drawn into `press`. Returns a cleanup. */
function trackRipple(
  target: HTMLElement,
  host: HTMLElement,
  press: HTMLElement
) {
  let grow: Animation | null = null
  let startedAt = 0
  let pointerId: number | null = null
  let touchTimer = 0
  let pendingTouch: PointerEvent | null = null

  const start = (e?: PointerEvent) => {
    const { width, height, left, top } = host.getBoundingClientRect()
    const maxDim = Math.max(width, height)
    const softEdge = Math.max(
      SOFT_EDGE_CONTAINER_RATIO * maxDim,
      SOFT_EDGE_MINIMUM_SIZE
    )
    const initial = Math.max(1, Math.floor(maxDim * INITIAL_ORIGIN_SCALE))
    const maxRadius = Math.hypot(width, height) + PADDING
    const scale = (maxRadius + softEdge) / initial
    const from = e
      ? { x: e.clientX - left - initial / 2, y: e.clientY - top - initial / 2 }
      : { x: (width - initial) / 2, y: (height - initial) / 2 }
    const to = { x: (width - initial) / 2, y: (height - initial) / 2 }

    grow?.cancel()
    press.style.width = press.style.height = `${initial}px`
    // Touch can delay the start, and the reduced-motion animation ends after 1ms.
    startedAt = performance.now()
    press.setAttribute("data-pressed", "")
    grow = press.animate(
      {
        transform: [
          `translate(${from.x}px, ${from.y}px) scale(1)`,
          `translate(${to.x}px, ${to.y}px) scale(${scale})`,
        ],
      },
      {
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 1
          : PRESS_GROW_MS,
        easing: EASING_STANDARD,
        fill: "forwards",
      }
    )
  }

  const end = () => {
    const animation = grow
    if (!animation) return
    const elapsed = performance.now() - startedAt
    const release = () => {
      if (grow === animation) press.removeAttribute("data-pressed")
    }
    if (elapsed >= MINIMUM_RIPPLE_MS) release()
    else window.setTimeout(release, Math.ceil(MINIMUM_RIPPLE_MS - elapsed))
  }

  const cleanupUp = () => {
    pointerId = null
    window.removeEventListener("blur", onPointerCancel)
    window.removeEventListener("pointerup", onPointerUp, true)
    window.removeEventListener("pointercancel", onPointerCancel, true)
  }
  const onPointerDown = (e: PointerEvent) => {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      isDisabled(target) ||
      !ownsInteraction(e, target)
    )
      return
    if (pointerId !== null) onPointerCancel()
    pointerId = e.pointerId
    if (e.pointerType === "touch") {
      pendingTouch = e
      touchTimer = window.setTimeout(() => {
        if (pendingTouch) start(pendingTouch)
        pendingTouch = null
      }, TOUCH_DELAY_MS)
    } else {
      start(e)
    }
    window.addEventListener("blur", onPointerCancel)
    window.addEventListener("pointerup", onPointerUp, true)
    window.addEventListener("pointercancel", onPointerCancel, true)
  }
  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return
    cleanupUp()
    if (pendingTouch) {
      // a quick tap: show the ripple anyway
      window.clearTimeout(touchTimer)
      start(pendingTouch)
      pendingTouch = null
    }
    end()
  }
  const onPointerCancel = (e?: Event) => {
    if (e instanceof PointerEvent && e.pointerId !== pointerId) return
    cleanupUp()
    window.clearTimeout(touchTimer)
    pendingTouch = null
    end()
  }
  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerId === pointerId && e.pointerType === "mouse" && grow) end()
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (
      e.target === target &&
      e.key === " " &&
      !e.repeat &&
      !isDisabled(target)
    ) {
      start()
      window.addEventListener("blur", onPointerCancel)
    }
  }
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === " " && e.target === target) {
      window.removeEventListener("blur", onPointerCancel)
      end()
    }
  }
  const onClick = (e: MouseEvent) => {
    if (
      e.detail === 0 &&
      !isDisabled(target) &&
      ownsInteraction(e, target) &&
      !press.hasAttribute("data-pressed")
    ) {
      start()
      end()
    }
  }

  // A control that turns "current" (navigation item, tab) has done its job:
  // let the ripple go at once instead of trailing over the new state.
  const settle = new MutationObserver(() => {
    if (isDisabled(target)) {
      onPointerCancel()
      return
    }
    if (!grow || !press.hasAttribute("data-pressed")) return
    if (
      !target.hasAttribute("data-active") &&
      !target.hasAttribute("aria-current")
    )
      return
    press.style.transitionDuration = "90ms"
    press.removeAttribute("data-pressed")
    window.setTimeout(
      () => press.style.removeProperty("transition-duration"),
      120
    )
  })
  settle.observe(target, {
    attributes: true,
    attributeFilter: ["data-active", "aria-current", ...disabledAttributes],
  })

  target.addEventListener("pointerdown", onPointerDown)
  target.addEventListener("pointerleave", onPointerLeave)
  target.addEventListener("blur", onPointerCancel)
  target.addEventListener("keydown", onKeyDown)
  target.addEventListener("keyup", onKeyUp)
  target.addEventListener("click", onClick)
  return () => {
    settle.disconnect()
    cleanupUp()
    window.clearTimeout(touchTimer)
    target.removeEventListener("pointerdown", onPointerDown)
    target.removeEventListener("pointerleave", onPointerLeave)
    target.removeEventListener("blur", onPointerCancel)
    target.removeEventListener("keydown", onKeyDown)
    target.removeEventListener("keyup", onKeyUp)
    target.removeEventListener("click", onClick)
    grow?.cancel()
    press.removeAttribute("data-pressed")
  }
}

/**
 * M3 press feedback. Drop it inside any interactive element: it marks the
 * element with `data-press` until release and draws an independent ripple,
 * clipped to the element's corners. The element needs `position: relative`
 * (the `state-layer` utility sets it). The ripple color is `currentColor`, or
 * `--ripple-color`.
 */
function Ripple({ disabled, className }: RippleProps) {
  const hostRef = React.useRef<HTMLSpanElement>(null)
  const pressRef = React.useRef<HTMLSpanElement>(null)

  React.useEffect(() => {
    const host = hostRef.current
    const target = host && controlOf(host)
    if (!target) return undefined
    return trackPress(target)
  }, [])

  React.useEffect(() => {
    const host = hostRef.current
    const press = pressRef.current
    const target = host && controlOf(host)
    if (!host || !press || !target || disabled) return undefined
    return trackRipple(target, host, press)
  }, [disabled])

  return (
    <span
      ref={hostRef}
      aria-hidden
      data-slot="ripple"
      className={cn("m3-ripple-host", className)}
    >
      <span ref={pressRef} className="m3-ripple" />
    </span>
  )
}

export { Ripple, trackPress }
