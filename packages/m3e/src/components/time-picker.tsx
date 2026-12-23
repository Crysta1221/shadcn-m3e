import * as React from "react"
import { cn } from "@/lib/m3e/cn"

import { Button } from "@/components/m3e/button"
import { ScrollField } from "@/components/m3e/scroll-field"
import { Ripple } from "@/components/m3e/ripple"
import { Icon } from "@/components/m3e/icon"

/*
 * M3 time picker (Compose TimePicker / TimeInput tokens): a 28dp-cornered
 * surface-container-high card, elevation 3.
 *   dial   — 256dp surface-container-highest circle; a 48dp primary handle on a
 *            2dp track. Choosing the hour moves on to the minutes.
 *   input  — two 96×72dp fields (Display Medium) with supporting labels.
 *   scroll — two 100×120dp scroll fields (M3 Expressive time picker specs).
 * The AM/PM buttons use separate surfaces and the active primary container.
 */
export type TimeValue = { hours: number; minutes: number }

type Mode = "dial" | "input" | "scroll"
type Field = "hours" | "minutes"

const DIAL = 256
const HANDLE = 48
const pad = (n: number) => String(n).padStart(2, "0")

function polar(angleDeg: number, radius: number) {
  const a = (angleDeg * Math.PI) / 180
  return {
    x: DIAL / 2 + radius * Math.sin(a),
    y: DIAL / 2 - radius * Math.cos(a),
  }
}

// Keep partial edits across blur, but let a new controlled value or a
// switch back to the visual picker supersede the draft.
function useTimeInput(
  value: number,
  min: number,
  max: number,
  editing: boolean,
  commit: (n: number) => number,
  display = value
) {
  const [draft, setDraft] = React.useState<{
    text: string
    value: number
    max: number
  } | null>(null)
  if (draft && (!editing || draft.value !== value || draft.max !== max))
    setDraft(null)
  const valid = (s: string) => s !== "" && Number(s) >= min && Number(s) <= max
  const text = draft?.text ?? pad(display)
  const invalid = !valid(text)
  return {
    value: text,
    "aria-invalid": invalid,
    onBlur: () => {
      if (!invalid) setDraft(null)
    },
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value.replace(/\D/g, "").slice(-2)
      // Compare the committed hour in 24-hour time, even when both periods
      // display the same digits.
      const expected = valid(next) ? commit(Number(next)) : value
      setDraft({ text: next, value: expected, max })
    },
  }
}

type TimePickerProps = Omit<
  React.ComponentProps<"div">,
  "onChange" | "defaultValue"
> & {
  value?: TimeValue
  defaultValue?: TimeValue
  onValueChange?: (value: TimeValue) => void
  /** 24-hour clock; default 12-hour with AM/PM */
  hour24?: boolean
  mode?: Mode
  defaultMode?: Mode
  inline?: boolean
  onModeChange?: (mode: Mode) => void
  title?: string
  onCancel?: () => void
  onConfirm?: (value: TimeValue) => void
}

function TimePicker({
  value: valueProp,
  defaultValue = { hours: 9, minutes: 30 },
  onValueChange,
  hour24 = false,
  mode: modeProp,
  defaultMode = "dial",
  inline = false,
  onModeChange,
  title = "Select time",
  onCancel,
  onConfirm,
  className,
  ...props
}: TimePickerProps) {
  const [inner, setInner] = React.useState(defaultValue)
  const [innerMode, setInnerMode] = React.useState<Mode>(defaultMode)
  const [field, setField] = React.useState<Field>("hours")
  const value = valueProp ?? inner
  const mode = modeProp ?? innerMode
  const [picker, setPicker] = React.useState<"dial" | "scroll">(
    mode === "scroll" ? "scroll" : "dial"
  )
  // The keyboard toggle returns to the last visual picker.
  if (mode !== "input" && mode !== picker) setPicker(mode)
  const dial = React.useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = React.useState(false)

  const commit = (next: TimeValue) => {
    setInner(next)
    onValueChange?.(next)
  }
  const pm = value.hours >= 12
  const shownHours = hour24 ? value.hours : value.hours % 12 || 12

  const setHour = (h: number) => {
    // keep AM/PM when choosing on a 12-hour dial
    const hours = hour24 ? h : (h % 12) + (pm ? 12 : 0)
    commit({ ...value, hours })
    return hours
  }
  const setMinute = (minutes: number) => {
    commit({ ...value, minutes })
    return minutes
  }
  const setPeriod = (toPm: boolean) => {
    if (toPm === pm) return
    commit({ ...value, hours: (value.hours + 12) % 24 })
  }
  const hour = useTimeInput(
    value.hours,
    hour24 ? 0 : 1,
    hour24 ? 23 : 12,
    mode === "input",
    setHour,
    shownHours
  )
  const minute = useTimeInput(value.minutes, 0, 59, mode === "input", setMinute)
  const errorId = React.useId()
  const invalid = hour["aria-invalid"] || minute["aria-invalid"]

  const fromPointer = (e: React.PointerEvent, finish: boolean) => {
    const box = dial.current!.getBoundingClientRect()
    const dx = e.clientX - (box.left + box.width / 2)
    const dy = e.clientY - (box.top + box.height / 2)
    let deg = (Math.atan2(dx, -dy) * 180) / Math.PI
    if (deg < 0) deg += 360
    if (field === "minutes") {
      commit({ ...value, minutes: Math.round(deg / 6) % 60 })
    } else {
      const step = Math.round(deg / 30) % 12 // 0 = top
      const innerRing = hour24 && Math.hypot(dx, dy) < (DIAL / 2) * 0.62
      // 24h: outer ring 12,1..11 · inner ring 0,13..23
      const hours = hour24
        ? innerRing
          ? step === 0
            ? 0
            : step + 12
          : step === 0
            ? 12
            : step
        : step === 0
          ? 12
          : step
      setHour(hour24 ? hours % 24 : hours)
    }
    if (finish && field === "hours") setField("minutes")
  }

  const labels =
    field === "hours"
      ? hour24
        ? [
            ...Array.from({ length: 12 }, (_, i) => ({
              text: String(i === 0 ? 12 : i),
              angle: i * 30,
              r: 100,
              v: i === 0 ? 12 : i,
            })),
            ...Array.from({ length: 12 }, (_, i) => ({
              text: pad(i === 0 ? 0 : i + 12),
              angle: i * 30,
              r: 64,
              v: i === 0 ? 0 : i + 12,
            })),
          ]
        : Array.from({ length: 12 }, (_, i) => ({
            text: String(i === 0 ? 12 : i),
            angle: i * 30,
            r: 100,
            v: i === 0 ? 12 : i,
          }))
      : Array.from({ length: 12 }, (_, i) => ({
          text: pad(i * 5),
          angle: i * 30,
          r: 100,
          v: i * 5,
        }))

  const selectedAngle =
    field === "minutes" ? value.minutes * 6 : (shownHours % 12) * 30
  const selectedRadius =
    field === "hours" && hour24 && (value.hours === 0 || value.hours > 12)
      ? 64
      : 100
  // keep the angle continuous so the handle takes the short way round (59 → 0)
  // (React-approved "adjust state during render": the previous target is state)
  const [angle, setAngle] = React.useState(selectedAngle)
  const nextAngle =
    angle + ((((selectedAngle - angle) % 360) + 540) % 360) - 180
  if (Math.abs(nextAngle - angle) > 0.001) setAngle(nextAngle)
  const onTickLabel = field === "minutes" && value.minutes % 5 !== 0

  const box = (f: Field) =>
    cn(
      "grid h-20 w-24 cursor-pointer place-items-center rounded-sm text-display-large tabular-nums focus-ring transition-colors motion-effects-fast outline-none",
      mode === "input" && "h-[72px] text-display-medium",
      mode === "dial" && hour24 && "w-[114px]",
      field === f
        ? "bg-primary-container text-on-primary-container"
        : "bg-surface-container-highest text-on-surface"
    )

  const compact = inline && mode === "scroll"
  const switchButton = (
    <Button
      variant="text"
      size="icon"
      aria-label={
        mode !== "input" ? "Switch to text input" : `Switch to ${picker}`
      }
      className="text-on-surface-variant"
      onClick={() => {
        const next = mode !== "input" ? "input" : picker
        setInnerMode(next)
        onModeChange?.(next)
      }}
    >
      <Icon
        name={
          mode !== "input"
            ? "keyboard"
            : picker === "scroll"
              ? "unfold_more"
              : "schedule"
        }
      />
    </Button>
  )
  return (
    <div
      role="group"
      aria-label={title}
      data-slot="time-picker"
      className={cn(
        "flex w-fit flex-col gap-5",
        !inline &&
          "rounded-2xl bg-surface-container-high p-6 shadow-elevation-3",
        compact && "[&_[data-slot=scroll-field]]:[--field-height:136px]",
        className
      )}
      {...props}
    >
      {!inline && (
        <p className="text-label-medium text-on-surface-variant">{title}</p>
      )}

      <div className={cn("flex items-start gap-2", compact && "gap-4")}>
        {mode === "scroll" ? (
          <div className="flex items-center">
            <ScrollField
              label="Hours"
              min={hour24 ? 0 : 1}
              max={hour24 ? 23 : 12}
              value={shownHours}
              onValueChange={setHour}
              loop
              digits={2}
            />
            <span
              aria-hidden
              className="flex w-4 items-center justify-center text-display-large-emphasized text-on-surface"
            >
              :
            </span>
            <ScrollField
              label="Minutes"
              value={value.minutes}
              onValueChange={setMinute}
              loop
              digits={2}
            />
          </div>
        ) : (
          <div className="flex items-center gap-1">
            {mode === "dial" ? (
              <button
                type="button"
                className={cn(
                  box("hours"),
                  "state-layer relative overflow-hidden"
                )}
                aria-label={`Hours: ${pad(shownHours)}`}
                aria-pressed={field === "hours"}
                onClick={() => setField("hours")}
              >
                <Ripple />
                {pad(shownHours)}
              </button>
            ) : (
              <div className="flex flex-col gap-1">
                <input
                  {...hour}
                  inputMode="numeric"
                  aria-label="Hour"
                  aria-describedby={hour["aria-invalid"] ? errorId : undefined}
                  className={cn(box("hours"), "w-24 text-center")}
                  onFocus={(event) => {
                    setField("hours")
                    event.currentTarget.select()
                  }}
                />
                <span className="text-body-small text-on-surface-variant">
                  Hour
                </span>
              </div>
            )}
            <span
              className={cn(
                "w-4 text-center text-on-surface",
                mode === "input"
                  ? "pb-6 text-display-large"
                  : "text-display-large"
              )}
            >
              :
            </span>
            {mode === "dial" ? (
              <button
                type="button"
                className={cn(
                  box("minutes"),
                  "state-layer relative overflow-hidden"
                )}
                aria-label={`Minutes: ${pad(value.minutes)}`}
                aria-pressed={field === "minutes"}
                onClick={() => setField("minutes")}
              >
                <Ripple />
                {pad(value.minutes)}
              </button>
            ) : (
              <div className="flex flex-col gap-1">
                <input
                  {...minute}
                  inputMode="numeric"
                  aria-label="Minute"
                  aria-describedby={
                    minute["aria-invalid"] ? errorId : undefined
                  }
                  className={cn(box("minutes"), "w-24 text-center")}
                  onFocus={(event) => {
                    setField("minutes")
                    event.currentTarget.select()
                  }}
                />
                <span className="text-body-small text-on-surface-variant">
                  Minute
                </span>
              </div>
            )}
          </div>
        )}
        <div
          className={cn(
            compact && "flex h-34 flex-col items-center justify-end"
          )}
        >
          {!hour24 && (
            <div
              role="radiogroup"
              aria-label="AM or PM"
              className={cn(
                "flex w-13 flex-col overflow-hidden rounded-sm border border-outline",
                compact
                  ? "h-24 w-10 pb-2"
                  : mode === "scroll"
                    ? "h-30"
                    : mode === "dial"
                      ? "h-20"
                      : "h-[72px]"
              )}
            >
              {(["AM", "PM"] as const).map((p) => {
                const on = (p === "PM") === pm
                return (
                  <button
                    key={p}
                    role="radio"
                    aria-checked={on}
                    type="button"
                    onClick={() => setPeriod(p === "PM")}
                    className={cn(
                      "state-layer relative flex-1 cursor-pointer overflow-hidden text-title-medium focus-ring transition-colors motion-effects-default outline-none first:border-b first:border-outline",
                      on
                        ? "bg-tertiary-container text-on-tertiary-container"
                        : "text-on-surface-variant"
                    )}
                  >
                    <Ripple />
                    {p}
                  </button>
                )
              })}
            </div>
          )}
          {compact && switchButton}
        </div>
      </div>

      {mode === "input" && invalid && (
        <p id={errorId} role="alert" className="text-body-small text-error">
          {hour["aria-invalid"] &&
            (hour24
              ? "Enter an hour from 00 to 23. "
              : "Enter an hour from 1 to 12. ")}
          {minute["aria-invalid"] && "Enter minutes from 00 to 59."}
        </p>
      )}

      {mode === "dial" && (
        <div
          ref={dial}
          role="slider"
          tabIndex={0}
          aria-label={field === "hours" ? "Hours" : "Minutes"}
          aria-valuenow={field === "hours" ? shownHours : value.minutes}
          aria-valuemin={field === "hours" ? (hour24 ? 0 : 1) : 0}
          aria-valuemax={field === "hours" ? (hour24 ? 23 : 12) : 59}
          onKeyDown={(e) => {
            const d =
              e.key === "ArrowUp" || e.key === "ArrowRight"
                ? 1
                : e.key === "ArrowDown" || e.key === "ArrowLeft"
                  ? -1
                  : 0
            if (!d) return
            e.preventDefault()
            if (field === "minutes")
              commit({ ...value, minutes: (value.minutes + d + 60) % 60 })
            else commit({ ...value, hours: (value.hours + d + 24) % 24 })
          }}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            setDragging(true)
            fromPointer(e, false)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              fromPointer(e, false)
          }}
          onPointerUp={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
            fromPointer(e, true)
            setDragging(false)
          }}
          onPointerCancel={() => setDragging(false)}
          className="relative touch-none self-center rounded-full bg-surface-container-highest outline-none select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-secondary"
          style={{ width: DIAL, height: DIAL }}
        >
          {/* track and handle turn together about the centre */}
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-1/2 left-1/2 size-0",
              !dragging && "transition-transform motion-spatial-default"
            )}
            style={{ transform: `rotate(${angle}deg)` }}
          >
            <span
              className={cn(
                "absolute bottom-0 -left-px w-0.5 bg-primary",
                !dragging && "transition-[height] motion-spatial-default"
              )}
              style={{ height: selectedRadius }}
            />
            <span
              className={cn(
                "absolute top-0 left-0 grid place-items-center rounded-full bg-primary",
                !dragging && "transition-transform motion-spatial-default"
              )}
              style={{
                width: HANDLE,
                height: HANDLE,
                transform: `translate(-50%, ${-selectedRadius - HANDLE / 2}px)`,
              }}
            >
              {onTickLabel && (
                <span className="size-1 rounded-full bg-on-primary" />
              )}
            </span>
          </div>
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 size-2 -translate-1/2 rounded-full bg-primary"
          />
          <div
            key={field}
            className="animate-in duration-(--md-sys-motion-spring-default-effects-duration) ease-effects-default fade-in-0"
          >
            {labels.map((l) => {
              const p = polar(l.angle, l.r)
              const selected =
                field === "hours"
                  ? (hour24 ? value.hours : shownHours) === l.v
                  : value.minutes === l.v
              return (
                <span
                  key={`${l.r}-${l.text}`}
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute grid size-12 -translate-1/2 place-items-center text-body-large tabular-nums",
                    selected ? "text-on-primary" : "text-on-surface"
                  )}
                  style={{ left: p.x, top: p.y }}
                >
                  {l.text}
                </span>
              )
            })}
          </div>
        </div>
      )}

      {(!compact || onConfirm || onCancel) && (
        <div className="flex items-center">
          {!compact && switchButton}
          <div className="flex-1" />
          {(onCancel || onConfirm) && (
            <div className="flex gap-2">
              <Button variant="text" onClick={onCancel}>
                Cancel
              </Button>
              <Button
                variant="text"
                disabled={invalid}
                onClick={() => {
                  if (!invalid) onConfirm?.(value)
                }}
              >
                OK
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export { TimePicker }
