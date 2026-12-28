import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { Icon } from "@/components/m3e/icon"
import { Button, type ButtonProps } from "@/components/m3e/button"
import { cn } from "@/lib/m3e/cn"

/*
 * M3 Expressive split button (Compose SplitButton* tokens): a leading action
 * and a trailing menu button 2dp apart. Outer corners are full, inner corners
 * size-dependent, growing on hover, keyboard focus or press. The open trailing button
 * rounds both sides. Its width includes the two token insets and icon.
 */
const splitSizes = {
  xs: {
    height: 32,
    offset: "-translate-x-[1px] rtl:translate-x-[1px]",
    inner: "4px",
    pressed: "8px",
    lead: "ps-3 pe-2.5",
    trail: "w-12 px-0",
    icon: "size-[22px]",
  },
  sm: {
    height: 40,
    offset: "-translate-x-[1px] rtl:translate-x-[1px]",
    inner: "4px",
    pressed: "12px",
    lead: "ps-4 pe-3",
    trail: "w-12 px-0",
    icon: "size-[22px]",
  },
  md: {
    height: 56,
    offset: "-translate-x-[2px] rtl:translate-x-[2px]",
    inner: "4px",
    pressed: "12px",
    lead: "px-6",
    trail: "w-14 px-0",
    icon: "size-[26px]",
  },
  lg: {
    height: 96,
    offset: "-translate-x-[3px] rtl:translate-x-[3px]",
    inner: "8px",
    pressed: "20px",
    lead: "px-12",
    trail: "w-24 px-0",
    icon: "size-[38px]",
  },
  xl: {
    height: 136,
    offset: "-translate-x-[6px] rtl:translate-x-[6px]",
    inner: "12px",
    pressed: "20px",
    lead: "px-16",
    trail: "w-34 px-0",
    icon: "size-[50px]",
  },
} as const

const splitButtonVariants = cva("inline-flex items-stretch gap-0.5")

type SplitButtonProps = React.ComponentProps<"div"> &
  VariantProps<typeof splitButtonVariants> & {
    variant?: ButtonProps["variant"]
    size?: keyof typeof splitSizes
    /** the leading action */
    onAction?: () => void
    /** the leading button's content */
    children: React.ReactNode
    /** whether the menu is open (drives the trailing button's shape) */
    open?: boolean
    /** props for the trailing button, e.g. a menu trigger's props */
    trailingProps?: Partial<ButtonProps>
    /** render the trailing button yourself, e.g. `<DropdownMenuTrigger render={…} />` */
    renderTrailing?: (button: React.ReactElement) => React.ReactElement
    trailingLabel?: string
  }

function SplitButton({
  className,
  variant = "default",
  size = "sm",
  onAction,
  children,
  open,
  trailingProps,
  renderTrailing,
  trailingLabel = "More options",
  style,
  ...props
}: SplitButtonProps) {
  const s = splitSizes[size]
  const buttonSize = size === "sm" ? "default" : size
  const trailing = (
    <Button
      variant={variant}
      size={buttonSize}
      aria-label={trailingLabel}
      data-open={open || undefined}
      className={cn(
        s.trail,
        "my-0",
        "rounded-s-(--split-inner) rounded-e-(--btn-h2) hover:rounded-s-(--split-pressed) focus-visible:rounded-s-(--split-pressed) data-press:rounded-s-(--split-pressed) data-press:rounded-e-(--btn-h2) data-open:rounded-(--btn-h2) data-open:hover:rounded-(--btn-h2) data-open:focus-visible:rounded-(--btn-h2) data-open:data-press:rounded-(--btn-h2)"
      )}
      {...trailingProps}
    >
      <Icon
        name="keyboard_arrow_down"
        className={cn(
          s.icon,
          "transition-transform duration-(--md-sys-motion-spring-fast-spatial-duration) ease-spatial-fast",
          open ? "rotate-180" : s.offset
        )}
      />
    </Button>
  )
  return (
    <div
      data-slot="split-button"
      className={cn(
        splitButtonVariants(),
        size === "xs" ? "my-2" : size === "sm" && "my-1",
        className
      )}
      style={
        {
          "--split-inner": s.inner,
          "--split-pressed": s.pressed,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      <Button
        variant={variant}
        size={buttonSize}
        onClick={onAction}
        className={cn(
          s.lead,
          "my-0",
          "rounded-s-(--btn-h2) rounded-e-(--split-inner) hover:rounded-e-(--split-pressed) focus-visible:rounded-e-(--split-pressed) data-press:rounded-s-(--btn-h2) data-press:rounded-e-(--split-pressed)"
        )}
      >
        {children}
      </Button>
      {renderTrailing ? renderTrailing(trailing) : trailing}
    </div>
  )
}

export { SplitButton }
