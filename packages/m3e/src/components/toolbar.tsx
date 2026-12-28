import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/m3e/cn"

/*
 * M3 Expressive toolbars (Compose FloatingToolbar / DockedToolbar tokens).
 *
 *   FloatingToolbar — 64dp pill, elevation 3, 8dp padding, 4dp between items,
 *                     16dp from the screen edge. `standard` is
 *                     surface-container; `vibrant` is primary-container with
 *                     on-primary-container content.
 *   DockedToolbar   — full-width 64dp bar on surface-container, 16dp side
 *                     padding, items spread 4–32dp apart.
 *
 * Put icon buttons (`<Button variant="text" size="icon">`) or toggles
 * (`<Toggle>`) inside; they pick up the toolbar's colors.
 */
// Preserve each filled or selected control's own container/content pair.
const CONTENT =
  "[&_:is([data-slot=button],[data-slot=toggle]):is(:not([data-variant]),[data-variant=text],[data-variant=ghost],[data-variant=link],[data-variant=outline],[data-variant=outlined]):not([data-pressed],[aria-pressed=true],[data-selected])]:text-inherit"

const toolbarItems = (element: HTMLDivElement) =>
  Array.from(
    element.querySelectorAll<HTMLElement>(
      'button,a,input:not([type="hidden"]),[role="checkbox"]'
    )
  ).filter((item) => item.closest('[role="toolbar"]') === element)

// Outer panels can hide or disable the whole toolbar without notifying its
// observer. Keep a tab stop ready for when the panel becomes interactive.
function available(item: HTMLElement) {
  if (item.matches('a:not([href],[role="button"])')) return false
  const toolbar = item.closest('[role="toolbar"]')
  // Keep hidden items in the managed set so they lose any previous tab stop.
  const blocked = item.closest(
    '[aria-disabled="true"],[aria-hidden="true"],[inert],[hidden]'
  )
  if (blocked && toolbar?.contains(blocked)) return false

  // The browser resolves fieldset inheritance, including the legend exception.
  if (!item.matches(":disabled")) return true
  return !toolbar?.contains(item.closest("[disabled]"))
}

function ToolbarSurface({
  orientation = "horizontal",
  onKeyDown,
  onFocusCapture,
  ref,
  ...props
}: React.ComponentProps<"div"> & { orientation?: "horizontal" | "vertical" }) {
  const root = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const element = root.current
    if (!element) return undefined
    const update = () => {
      const items = toolbarItems(element)
      const controls = items.filter(available)
      const active =
        controls.find((item) => item === document.activeElement) ??
        controls.find((item) => item.tabIndex === 0) ??
        controls[0]
      items.forEach((item) => {
        item.tabIndex = item === active ? 0 : -1
      })
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(element, {
      childList: true,
      subtree: true,
      attributeFilter: [
        "disabled",
        "aria-disabled",
        "aria-hidden",
        "role",
        "inert",
        "hidden",
        "href",
        "type",
      ],
    })
    return () => observer.disconnect()
  }, [])
  return (
    <div
      ref={(element) => {
        root.current = element
        if (typeof ref === "function") return ref(element)
        if (ref) ref.current = element
      }}
      role="toolbar"
      tabIndex={-1}
      aria-orientation={orientation}
      onFocusCapture={(event) => {
        onFocusCapture?.(event)
        const items = toolbarItems(event.currentTarget)
        if (!items.some((item) => item === event.target && available(item)))
          return
        items.forEach((item) => {
          item.tabIndex = item === event.target ? 0 : -1
        })
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (
          event.defaultPrevented ||
          !(event.target instanceof HTMLElement) ||
          event.target.closest('[role="radiogroup"]') ||
          event.target.isContentEditable ||
          event.target.matches("textarea,select") ||
          (event.target instanceof HTMLInputElement &&
            ![
              "checkbox",
              "radio",
              "button",
              "submit",
              "reset",
              "image",
              "file",
              "color",
            ].includes(event.target.type))
        )
          return
        const controls = toolbarItems(event.currentTarget).filter(available)
        const current = controls.findIndex(
          (item) => item === document.activeElement
        )
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
        const forward =
          orientation === "vertical"
            ? "ArrowDown"
            : rtl
              ? "ArrowLeft"
              : "ArrowRight"
        const back =
          orientation === "vertical"
            ? "ArrowUp"
            : rtl
              ? "ArrowRight"
              : "ArrowLeft"
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? controls.length - 1
              : event.key === forward
                ? (current + 1) % controls.length
                : event.key === back
                  ? (current - 1 + controls.length) % controls.length
                  : -1
        if (next < 0) return
        event.preventDefault()
        controls[next]?.focus()
      }}
      {...props}
    />
  )
}

const floatingToolbarVariants = cva(
  `inline-flex items-center gap-1 rounded-full p-2 shadow-elevation-3 ${CONTENT}`,
  {
    variants: {
      variant: {
        standard: "bg-surface-container text-on-surface-variant",
        vibrant: "bg-primary-container text-on-primary-container",
      },
      orientation: {
        horizontal: "h-16",
        vertical: "w-16 flex-col",
      },
    },
    defaultVariants: { variant: "standard", orientation: "horizontal" },
  }
)

type FloatingToolbarProps = React.ComponentProps<"div"> &
  VariantProps<typeof floatingToolbarVariants>

function FloatingToolbar({
  className,
  variant,
  orientation,
  ...props
}: FloatingToolbarProps) {
  return (
    <ToolbarSurface
      role="toolbar"
      orientation={orientation ?? "horizontal"}
      aria-orientation={orientation ?? "horizontal"}
      data-slot="floating-toolbar"
      data-variant={variant ?? "standard"}
      className={cn(
        floatingToolbarVariants({ variant, orientation }),
        className
      )}
      {...props}
    />
  )
}

function DockedToolbar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <ToolbarSurface
      role="toolbar"
      data-slot="docked-toolbar"
      className={cn(
        "flex h-16 w-full items-center justify-between gap-1 bg-surface-container px-4 text-on-surface-variant",
        CONTENT,
        className
      )}
      {...props}
    />
  )
}

export { FloatingToolbar, DockedToolbar, floatingToolbarVariants }
