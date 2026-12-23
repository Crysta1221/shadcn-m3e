"use client"

import * as React from "react"
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import { useRender } from "@base-ui/react/use-render"
import { cn } from "@/lib/m3e/cn"
import { usePortalContainer } from "@/components/m3e/portal-container"

function TooltipProvider({
  delay = 500,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delay={delay}
      {...props}
    />
  )
}

// Base UI 1.8 tracks which trigger opened the tooltip, but supplies no description.
const TooltipContext = React.createContext<{
  id?: string
  setId: (id?: string) => void
} | null>(null)

function Tooltip({ ...props }: TooltipPrimitive.Root.Props) {
  const [id, setId] = React.useState<string>()
  const context = React.useMemo(() => ({ id, setId }), [id])
  return (
    <TooltipContext.Provider value={context}>
      <TooltipPrimitive.Root data-slot="tooltip" {...props} />
    </TooltipContext.Provider>
  )
}

// Keep Base UI's ref and event composition when using the trigger render callback.
function TriggerButton({
  render,
  ...props
}: useRender.ComponentProps<"button">) {
  return useRender({ defaultTagName: "button", render, props })
}

function TooltipTrigger({ render, ...props }: TooltipPrimitive.Trigger.Props) {
  const id = React.useContext(TooltipContext)?.id
  const element = React.isValidElement<React.AriaAttributes>(render)
    ? render
    : null
  const existing = element?.props["aria-describedby"]
  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      {...props}
      render={(button, state) => {
        const describedBy =
          [button["aria-describedby"], existing, state.open && id]
            .filter(Boolean)
            .join(" ") || undefined
        const trigger = { ...button, "aria-describedby": describedBy }
        if (typeof render === "function") return render(trigger, state)
        return (
          <TriggerButton
            {...trigger}
            render={
              element && existing
                ? React.cloneElement(element, {
                    "aria-describedby": describedBy,
                  })
                : render
            }
          />
        )
      }}
    />
  )
}

function TooltipContent({
  id: idProp,
  hidden,
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  const container = usePortalContainer()
  const generatedId = React.useId()
  const id = idProp ?? generatedId
  const setId = React.useContext(TooltipContext)?.setId
  React.useEffect(() => {
    setId?.(hidden ? undefined : id)
    return () => setId?.(undefined)
  }, [id, hidden, setId])
  return (
    <TooltipPrimitive.Portal container={container}>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          role="tooltip"
          id={id}
          hidden={hidden}
          className={cn(
            "z-50 inline-flex min-h-6 w-fit max-w-[320px] min-w-10 motion-popup items-center justify-center gap-1.5 rounded-xs bg-inverse-surface px-2 py-1 text-body-small text-inverse-on-surface has-data-[slot=kbd]:pr-1 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:bg-inverse-on-surface/20 **:data-[slot=kbd]:text-inverse-on-surface",
            className
          )}
          {...props}
        >
          {children}
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
