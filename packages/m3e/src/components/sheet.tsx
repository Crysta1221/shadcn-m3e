import * as React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { cn } from "@/lib/m3e/cn"
import { CloseIcon } from "@/components/m3e/symbols"

import { Button } from "@/components/m3e/button"
import { dialogInitialFocus } from "@/components/m3e/dialog-initial-focus"
import { usePortalContainer } from "@/components/m3e/portal-container"

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn("fixed inset-0 z-50 bg-scrim/32 motion-scrim", className)}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
}) {
  const container = usePortalContainer()
  const portal = React.useRef<HTMLDivElement>(null)
  return (
    <SheetPrimitive.Portal
      ref={portal}
      container={container}
      data-slot="sheet-portal"
      // Measure embedded hosts outside flex/grid flow without stacking the
      // portal. At the root a positioned body can be narrower than the viewport.
      className={
        side === "bottom" && container !== undefined
          ? "@container/m3-sheet absolute inset-x-0 top-0"
          : undefined
      }
    >
      <SheetOverlay />
      <SheetPrimitive.Popup
        initialFocus={(type) => dialogInitialFocus(portal.current, type)}
        data-slot="sheet-content"
        data-side={side}
        data-viewport={
          side === "bottom" && container === undefined ? "" : undefined
        }
        className={cn(
          "fixed z-50 flex motion-sheet flex-col overflow-y-auto bg-surface-container-low text-body-medium text-on-surface-variant shadow-elevation-1 data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:m3-bottom-sheet data-[side=bottom]:h-auto data-[side=bottom]:rounded-t-2xl data-[side=bottom]:[--sheet-from:0_100%] data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-[min(75%,24rem)] data-[side=left]:rounded-r-lg data-[side=left]:[--sheet-from:-100%_0] data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-[min(75%,24rem)] data-[side=right]:rounded-l-lg data-[side=right]:[--sheet-from:100%_0] data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:m3-dialog-bounds data-[side=top]:rounded-b-2xl data-[side=top]:[--sheet-from:0_-100%]",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-4 right-4"
                size="icon"
              />
            }
          >
            <CloseIcon />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-1.5 p-6 pr-16", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        "mt-auto flex gap-2 border-t border-outline-variant px-6 py-4",
        className
      )}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-heading text-title-large text-on-surface-variant",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-body-medium text-on-surface-variant", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
