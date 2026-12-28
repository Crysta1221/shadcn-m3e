import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cn } from "@/lib/m3e/cn"

import { fabVariants } from "@/components/m3e/fab"
import { Icon } from "@/components/m3e/icon"
import { Ripple } from "@/components/m3e/ripple"

/*
 * M3 Expressive FAB menu (Compose FabMenu tokens): a FAB that opens a stack of
 * up to six pill actions. While open the FAB becomes a 56dp primary circle
 * with a close icon; the items are 56dp tall pills with 24dp side padding,
 * 8dp between icon and label, 4dp apart, elevation 3, and spring in one after
 * the other, nearest the FAB first.
 */
type FabMenuContextValue = {
  open: boolean
  setOpen: (open: boolean) => void
  count: React.RefObject<number>
  setTrigger: (node: HTMLButtonElement | null) => void
  openAt: (last: boolean) => void
  menuId: string
}
const FabMenuContext = React.createContext<FabMenuContextValue | null>(null)

function useFabMenu() {
  const ctx = React.useContext(FabMenuContext)
  if (!ctx) throw new Error("FabMenu parts must be used inside <FabMenu>")
  return ctx
}

type FabMenuProps = React.ComponentProps<"div"> & {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

function FabMenu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  children,
  ref: forwardedRef,
  ...props
}: FabMenuProps) {
  const [inner, setInner] = React.useState(defaultOpen)
  const open = openProp ?? inner
  const ref = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(forwardedRef, () => ref.current!, [])
  const count = React.useRef(0)
  const trigger = React.useRef<HTMLButtonElement>(null)
  const setTrigger = React.useCallback((node: HTMLButtonElement | null) => {
    trigger.current = node
  }, [])
  const focusLast = React.useRef(false)
  const menuId = React.useId()

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (
        !next &&
        ref.current
          ?.querySelector('[role="menu"]')
          ?.contains(document.activeElement)
      )
        trigger.current?.focus()
      setInner(next)
      onOpenChange?.(next)
    },
    [onOpenChange]
  )

  React.useLayoutEffect(() => {
    const root = ref.current
    const menu = root?.querySelector<HTMLElement>('[role="menu"]')
    if (!open || !root || !menu) return undefined

    // Positioned wrappers can be as small as the FAB. Only clipping
    // ancestors limit how far the stack can extend above it.
    const clips: HTMLElement[] = []
    for (
      let el = root.parentElement;
      el && el !== document.documentElement;
      el = el.parentElement
    ) {
      if (
        ["hidden", "clip", "scroll", "auto"].includes(
          getComputedStyle(el).overflowY
        )
      )
        clips.push(el)
    }
    const measure = () => {
      const anchor = Math.min(
        root.getBoundingClientRect().top,
        trigger.current?.getBoundingClientRect().top ?? Infinity
      )
      const top = Math.max(
        0,
        ...clips.map((el) => el.getBoundingClientRect().top + el.clientTop)
      )
      menu.style.maxHeight = `${Math.max(0, anchor - top)}px`

      // Keep the ring inside the scrollport without scrolling a host page.
      const item = menu.querySelector<HTMLElement>('[role="menuitem"]:focus')
      if (!item) return
      const padding = parseFloat(getComputedStyle(menu).paddingTop)
      const first = item.offsetTop - padding
      const last =
        item.offsetTop + item.offsetHeight + padding - menu.clientHeight
      if (menu.scrollTop > first) menu.scrollTop = first
      else if (menu.scrollTop < last) menu.scrollTop = last
    }
    const onScroll = (event: Event) => {
      if (
        event.target === document ||
        (event.target instanceof Element && event.target.contains(root))
      )
        measure()
    }
    const observer = new ResizeObserver(measure)
    clips.forEach((el) => observer.observe(el))
    measure()
    window.addEventListener("resize", measure)
    window.addEventListener("scroll", onScroll, true)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", measure)
      window.removeEventListener("scroll", onScroll, true)
    }
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const items = ref.current?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([disabled]):not([aria-disabled="true"])'
    )
    items?.[focusLast.current ? items.length - 1 : 0]?.focus()
    focusLast.current = false
  }, [open])

  React.useEffect(() => {
    if (!open) return undefined
    const onDown = (e: PointerEvent) => {
      if (!(e.target instanceof Node && ref.current?.contains(e.target)))
        setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        e.target instanceof Node &&
        ref.current?.contains(e.target)
      ) {
        e.preventDefault()
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener("pointerdown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open, setOpen])

  return (
    <FabMenuContext.Provider
      value={{
        open,
        setOpen,
        count,
        setTrigger,
        openAt: (last) => {
          focusLast.current = last
          setOpen(true)
        },
        menuId,
      }}
    >
      <div
        ref={ref}
        data-slot="fab-menu"
        data-open={open || undefined}
        className={cn("relative inline-flex flex-col", className)}
        {...props}
      >
        {children}
      </div>
    </FabMenuContext.Provider>
  )
}

type FabMenuTriggerProps = Omit<ButtonPrimitive.Props, "color"> & {
  /** the icon while closed; the open state always shows a close icon */
  icon?: React.ReactNode
}

function FabMenuTrigger({
  className,
  icon,
  children,
  onClick,
  onKeyDown,
  ref,
  ...props
}: FabMenuTriggerProps) {
  const { open, setOpen, setTrigger, openAt, menuId } = useFabMenu()
  // Base UI can replace the rendered button without remounting the trigger.
  const triggerRef = React.useCallback(
    (node: HTMLButtonElement | null) => {
      setTrigger(node)
      if (typeof ref !== "function") {
        if (ref) ref.current = node
        return undefined
      }
      const cleanup = ref(node)
      if (typeof cleanup !== "function") return undefined
      return () => {
        setTrigger(null)
        cleanup()
      }
    },
    [ref, setTrigger]
  )
  return (
    <ButtonPrimitive
      ref={triggerRef}
      data-slot="fab-menu-trigger"
      aria-expanded={open}
      aria-haspopup="menu"
      aria-controls={menuId}
      aria-label={children ? undefined : open ? "Close actions" : "Create"}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setOpen(!open)
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (
          event.defaultPrevented ||
          !["ArrowDown", "ArrowUp"].includes(event.key)
        )
          return
        event.preventDefault()
        openAt(event.key === "ArrowUp")
      }}
      className={cn(
        fabVariants({
          color: open ? "primary" : "primary-container",
          size: "default",
        }),
        "motion-spring-shape",
        open && "rounded-[28px]",
        className
      )}
      {...props}
    >
      <Ripple />
      <span className="relative grid size-6 place-items-center">
        <span
          className={cn(
            "absolute motion-scale-fade",
            open ? "scale-50 rotate-90 opacity-0" : "scale-100 opacity-100"
          )}
        >
          {icon ?? <Icon name="add" />}
        </span>
        <span
          className={cn(
            "absolute motion-scale-fade",
            open ? "scale-100 opacity-100" : "scale-50 -rotate-90 opacity-0"
          )}
        >
          <Icon name="close" size={20} />
        </span>
      </span>
      {children}
    </ButtonPrimitive>
  )
}

/** The stack sits above the trigger, aligned to its inline end by default. */
function FabMenuContent({
  className,
  children,
  align = "end",
  onKeyDown,
  ...props
}: React.ComponentProps<"div"> & { align?: "start" | "end" }) {
  const { open, menuId, setOpen } = useFabMenu()
  const items = React.Children.toArray(children)
  return (
    <div
      role="menu"
      tabIndex={-1}
      id={menuId}
      aria-label="Actions"
      aria-hidden={!open || undefined}
      inert={!open}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented) return
        if (event.key === "Tab") {
          setTimeout(() => setOpen(false), 0)
          return
        }
        const controls = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            '[role="menuitem"]:not([disabled]):not([aria-disabled="true"])'
          )
        )
        const index = controls.findIndex(
          (item) => item === document.activeElement
        )
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? controls.length - 1
              : event.key === "ArrowDown"
                ? (index + 1) % controls.length
                : event.key === "ArrowUp"
                  ? (index - 1 + controls.length) % controls.length
                  : -1
        if (next < 0) return
        event.preventDefault()
        controls[next]?.focus()
      }}
      data-slot="fab-menu-content"
      data-open={open || undefined}
      className={cn(
        // Keep the 8dp gap and room for focus rings inside the scrollport.
        "absolute bottom-full flex scroll-py-2 flex-col gap-1 overflow-y-auto p-2 transition-none",
        align === "end" ? "inset-e-0 items-end" : "inset-s-0 items-start",
        !open && "pointer-events-none",
        className
      )}
      {...props}
    >
      {items.map((child, i) =>
        React.isValidElement<{ style?: React.CSSProperties }>(child)
          ? React.cloneElement(child, {
              // the item nearest the FAB (last) springs in first
              style: {
                ...child.props.style,
                "--i": items.length - 1 - i,
              } as React.CSSProperties,
            })
          : child
      )}
    </div>
  )
}

type FabMenuItemProps = Omit<ButtonPrimitive.Props, "color"> & {
  icon?: React.ReactNode
}

function FabMenuItem({
  className,
  icon,
  children,
  onClick,
  ...props
}: FabMenuItemProps) {
  const { open, setOpen } = useFabMenu()
  return (
    <ButtonPrimitive
      role="menuitem"
      data-slot="fab-menu-item"
      tabIndex={-1}
      onClick={(e) => {
        onClick?.(e)
        setOpen(false)
      }}
      className={cn(
        "state-layer relative inline-flex h-14 shrink-0 cursor-pointer items-center gap-2 overflow-hidden rounded-full bg-primary-container px-6 text-title-medium whitespace-nowrap text-on-primary-container shadow-elevation-3 focus-ring outline-none",
        "motion-scale-fade motion-safe:[transition-delay:calc(var(--i,0)*35ms)]",
        open
          ? "translate-y-0 scale-100 opacity-100"
          : "translate-y-4 scale-75 opacity-0 motion-safe:[transition-delay:0ms]",
        "[&_svg]:size-6",
        className
      )}
      {...props}
    >
      <Ripple />
      {icon}
      {children}
    </ButtonPrimitive>
  )
}

export { FabMenu, FabMenuTrigger, FabMenuContent, FabMenuItem }
