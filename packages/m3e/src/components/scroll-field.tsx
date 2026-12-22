import * as React from "react"
import { Ripple } from "@/components/m3e/ripple"
import { cn } from "@/lib/m3e/cn"

/*
 * M3 Expressive scroll fields (m3.material.io/components/scroll-fields):
 * 120dp viewport, 100/144/186dp minimum widths per the sizing guidelines.
 * Center the active value on surface-container-lowest. The neighboring
 * values peek out above and below it in the outline color.
 */
type ScrollFieldProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  label: string
  min?: number
  max?: number
  step?: number
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  loop?: boolean
  size?: "sm" | "md" | "lg"
  /** Minimum digit count, including leading zeros. */
  digits?: number
  disabled?: boolean
}

// md3.io uses a 64dp active line box with 4dp between rows.
const ROW = 68

function ScrollField({
  label,
  min = 0,
  max = 59,
  step = 1,
  value,
  defaultValue = min,
  onValueChange,
  loop = false,
  size = "sm",
  digits = 1,
  disabled = false,
  className,
  ...props
}: ScrollFieldProps) {
  const [inner, setInner] = React.useState(defaultValue)
  const [draft, setDraft] = React.useState<string | null>(null)
  const [moving, setMoving] = React.useState<number | null>(null)
  const wheel = React.useRef<HTMLDivElement>(null)
  const drag = React.useRef<{ id: number; y: number; top: number } | null>(null)
  const dragged = React.useRef(false)
  const restoreFocus = React.useRef(false)
  const errorId = React.useId()
  const stride = Number.isFinite(step) && step > 0 ? step : 1
  const count = Math.max(1, Math.floor((max - min) / stride) + 1)
  const clamp = (index: number) => Math.max(0, Math.min(count - 1, index))
  const index = clamp(Math.round(((value ?? inner) - min) / stride))
  const current = min + index * stride
  const format = (n: number) =>
    (n < 0 ? "-" : "") + String(Math.abs(n)).padStart(digits, "0")
  const repeat = loop && count > 1
  const center = (repeat ? count : 0) + index
  const active = moving ?? center
  const editing = draft !== null && !disabled
  const parsed = Number(draft)
  const invalid =
    editing &&
    (!/^-?\d+$/.test(draft) ||
      parsed < min ||
      parsed > max ||
      !Number.isInteger((parsed - min) / stride))

  function select(next: number) {
    const i = repeat ? ((next % count) + count) % count : clamp(next)
    if (disabled || i === index) return
    const n = min + i * stride
    setInner(n)
    onValueChange?.(n)
  }

  // The middle copy leaves room to scroll through either end. Recenter
  // after snapping so momentum is never interrupted by a controlled update.
  React.useLayoutEffect(() => {
    if (wheel.current) wheel.current.scrollTop = center * ROW
  }, [center])

  React.useLayoutEffect(() => {
    if (!editing && restoreFocus.current) {
      restoreFocus.current = false
      wheel.current?.focus({ preventScroll: true })
    }
  }, [editing])

  function release(event: React.PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return
    drag.current = null
    if (!dragged.current) return
    const el = event.currentTarget
    const next = Math.round(el.scrollTop / ROW)
    el.scrollTop = center * ROW
    delete el.dataset.dragging
    setMoving(null)
    if (event.type === "pointerup") select(next)
  }

  function finish(save: boolean) {
    if (save && invalid) return
    if (save) select((parsed - min) / stride)
    restoreFocus.current = true
    setDraft(null)
  }

  return (
    <div
      data-slot="scroll-field"
      className={cn(
        "relative h-(--field-height) w-fit rounded-lg bg-surface-container-lowest text-on-surface tabular-nums [--field-height:120px]",
        size === "sm" ? "min-w-25" : size === "md" ? "min-w-36" : "min-w-46.5",
        disabled && "pointer-events-none opacity-38",
        className
      )}
      {...props}
    >
      <div
        ref={wheel}
        role="spinbutton"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={min + (count - 1) * stride}
        aria-valuenow={current}
        aria-valuetext={format(current)}
        aria-disabled={disabled}
        aria-hidden={editing}
        tabIndex={disabled || editing ? -1 : 0}
        className={cn(
          "h-full cursor-grab snap-y snap-mandatory scrollbar-none overscroll-contain rounded-[inherit] py-[calc((var(--field-height)-68px)/2)] focus-ring outline-none data-dragging:cursor-grabbing data-dragging:snap-none data-pointer:outline-none!",
          disabled || editing ? "overflow-hidden" : "overflow-y-auto",
          editing && "invisible"
        )}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || disabled) return
          event.currentTarget.dataset.pointer = ""
          dragged.current = false
          // Touch already has native kinetic scrolling and snap.
          if (event.pointerType === "touch") return
          const el = event.currentTarget
          el.focus({ preventScroll: true })
          drag.current = {
            id: event.pointerId,
            y: event.clientY,
            top: el.scrollTop,
          }
          // Capture on the row so a stationary click still edits or selects it.
          const target =
            event.target instanceof Element
              ? event.target.closest("button")
              : null
          ;(target ?? el).setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          const start = drag.current
          if (!start || event.pointerId !== start.id) return
          const dy = start.y - event.clientY
          if (!dragged.current && Math.abs(dy) < 4) return
          dragged.current = true
          const el = event.currentTarget
          el.dataset.dragging = ""
          const top = start.top + dy
          const span = count * ROW
          el.scrollTop = repeat ? span + (((top % span) + span) % span) : top
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onClickCapture={(event) => {
          if (dragged.current && event.detail > 0) {
            event.preventDefault()
            event.stopPropagation()
          }
        }}
        onScroll={(event) => {
          const next = Math.round(event.currentTarget.scrollTop / ROW)
          setMoving(next === center ? null : next)
        }}
        onScrollEnd={(event) => {
          if (drag.current) return
          setMoving(null)
          const el = event.currentTarget
          const next = Math.round(el.scrollTop / ROW)
          if (next === center || editing) return
          el.scrollTop = center * ROW
          select(next)
        }}
        onBlur={(event) => {
          delete event.currentTarget.dataset.pointer
        }}
        onKeyDown={(event) => {
          delete event.currentTarget.dataset.pointer
          if (disabled || event.altKey || event.ctrlKey || event.metaKey) return
          switch (event.key) {
            case "ArrowUp":
              select(index + 1)
              break
            case "ArrowDown":
              select(index - 1)
              break
            case "Home":
              select(0)
              break
            case "End":
              select(count - 1)
              break
            case "Enter":
            case " ":
              setDraft(format(current))
              break
            default:
              if (!/^[0-9-]$/.test(event.key)) return
              setDraft(event.key)
          }
          event.preventDefault()
        }}
      >
        {Array.from({ length: count * (repeat ? 3 : 1) }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              wheel.current?.focus({ preventScroll: true })
              if (i === center) setDraft(format(current))
              else select(i)
            }}
            className={cn(
              "cursor-inherit state-layer relative flex h-17 w-full snap-center items-center justify-center rounded-md focus-ring select-none",
              size === "lg" ? "px-6" : "px-4",
              i === active
                ? "text-display-large-emphasized"
                : "text-display-medium text-outline"
            )}
          >
            {Math.abs(i - active) <= 1 && <Ripple />}
            {format(min + (i % count) * stride)}
          </button>
        ))}
      </div>
      {editing && (
        <>
          <input
            aria-label={label}
            aria-invalid={invalid}
            aria-describedby={invalid ? errorId : undefined}
            ref={(el) => {
              if (el && el !== document.activeElement) {
                el.focus()
                if (draft === format(current)) el.select()
              }
            }}
            inputMode={min < 0 ? "text" : "numeric"}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => {
              if (!restoreFocus.current && !invalid)
                select((parsed - min) / stride)
              setDraft(null)
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" || event.key === "Enter") {
                event.preventDefault()
                event.stopPropagation()
                finish(event.key === "Enter")
              }
            }}
            className={cn(
              "absolute inset-0 size-full rounded-[inherit] bg-transparent text-center text-display-large-emphasized text-primary caret-primary outline-2 -outline-offset-2 outline-primary",
              invalid && "text-error outline-error"
            )}
          />
          {invalid && (
            <span
              id={errorId}
              role="alert"
              className="absolute top-full left-0 text-body-small text-error"
            >
              Use {min}–{min + (count - 1) * stride} in steps of {stride}.
            </span>
          )}
        </>
      )}
    </div>
  )
}

export { ScrollField, type ScrollFieldProps }
