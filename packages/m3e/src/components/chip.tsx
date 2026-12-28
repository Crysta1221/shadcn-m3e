import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"

import { Icon } from "@/components/m3e/icon"
import { Ripple } from "@/components/m3e/ripple"
import { cn } from "@/lib/m3e/cn"

/*
 * M3 chips (Compose AssistChip / FilterChip / InputChip / SuggestionChip
 * tokens): 32dp, small (8dp) corners, label large, 18dp icons; the
 * expressive 40dp and 56dp sizes widen the padding and icon with them.
 *   flat:     1dp outline-variant outline
 *   elevated: surface-container-low, elevation 1
 *   selected: secondary-container, no outline, fully rounded (M3 Expressive).
 *   People input chips stay fully rounded in both states.
 */
const chipVariants = cva(
  "group/chip state-layer relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-sm px-4 text-label-large whitespace-nowrap text-on-surface-variant focus-ring transition-shape outline-none select-none disabled:pointer-events-none disabled:opacity-38 has-data-[slot=chip-leading]:ps-2 has-data-[slot=chip-trailing]:pe-2 [&_[data-slot=chip-leading]]:text-primary [&>*:not([data-slot=ripple])]:relative",
  {
    variants: {
      variant: {
        flat: "border border-outline-variant",
        elevated: "bg-surface-container-low shadow-elevation-1",
      },
      size: {
        default: "my-2 [--chip-radius:16px]",
        md: "my-1 h-10 px-5 [--chip-radius:20px] has-data-[slot=chip-leading]:ps-3 has-data-[slot=chip-trailing]:pe-3",
        lg: "h-14 px-6 text-title-medium [--chip-radius:28px] has-data-[slot=chip-leading]:ps-4 has-data-[slot=chip-trailing]:pe-4",
      },
    },
    defaultVariants: { variant: "flat", size: "default" },
  }
)

const SELECTED =
  "data-pressed:rounded-(--chip-radius) data-pressed:border-transparent data-pressed:bg-secondary-container data-pressed:text-on-secondary-container data-pressed:[&_[data-slot=chip-leading]]:text-on-secondary-container"

type ChipBaseProps = VariantProps<typeof chipVariants> & {
  /** leading icon (Material Symbols name or a node) */
  icon?: React.ReactNode
}

/** icons step up with the height: 18dp at 32, 20 at 40, 24 at 56 */
const iconSizeOf = (size: ChipBaseProps["size"]) =>
  size === "lg" ? 24 : size === "md" ? 20 : 18

function leading(icon: React.ReactNode, size: ChipBaseProps["size"]) {
  if (!icon) return null
  return (
    <span data-slot="chip-leading" className="inline-flex">
      {typeof icon === "string" ? (
        <Icon name={icon} size={iconSizeOf(size)} />
      ) : (
        icon
      )}
    </span>
  )
}

/** Assist / suggestion chip: a small action. */
function Chip({
  className,
  variant,
  size,
  icon,
  children,
  ...props
}: ButtonPrimitive.Props & ChipBaseProps) {
  return (
    <ButtonPrimitive
      data-slot="chip"
      className={cn(
        chipVariants({ variant, size }),
        "m3-touch-target min-w-12 text-on-surface",
        className
      )}
      {...props}
    >
      <Ripple />
      {leading(icon, size)}
      {children}
    </ButtonPrimitive>
  )
}

/** Filter chip: toggles; shows a check while selected. */
function FilterChip({
  className,
  variant,
  size,
  icon,
  children,
  ...props
}: TogglePrimitive.Props & ChipBaseProps) {
  return (
    <TogglePrimitive
      data-slot="filter-chip"
      className={cn(
        chipVariants({ variant, size }),
        SELECTED,
        // Keep 16dp of leading space without a glyph. With a glyph the compact
        // arrangement in FilterChipDefaults uses an 8dp inset and a 4dp gap.
        (!size || size === "default") &&
          (icon ? "gap-1" : "data-pressed:gap-1"),
        "group m3-touch-target min-w-12 rounded-md motion-spring-shape data-press:rounded-sm data-press:data-pressed:rounded-sm [&_[data-slot=chip-leading]]:text-current",
        className
      )}
      {...props}
    >
      <Ripple />
      <span
        data-slot="chip-leading"
        className={cn(
          "inline-grid items-center transition-[grid-template-columns] duration-(--md-sys-motion-spring-fast-spatial-duration) ease-spatial-fast",
          icon
            ? "grid-cols-[1fr]"
            : "grid-cols-[0fr] group-data-pressed:grid-cols-[1fr]"
        )}
      >
        <span className="flex overflow-hidden">
          <span className="hidden group-data-pressed:flex">
            <Icon name="check" size={iconSizeOf(size)} />
          </span>
          <span className="flex group-data-pressed:hidden">
            {typeof icon === "string" ? (
              <Icon name={icon} size={iconSizeOf(size)} />
            ) : (
              icon
            )}
          </span>
        </span>
      </span>
      {children}
    </TogglePrimitive>
  )
}

/** Input chip: a piece of user input, with an optional remove button. */
function InputChip({
  className,
  variant,
  size,
  icon,
  children,
  person,
  selected,
  onRemove,
  onClick,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  removeLabel = "Remove",
  ...props
}: React.ComponentProps<"span"> &
  ChipBaseProps & {
    person?: boolean
    selected?: boolean
    onRemove?: () => void
    removeLabel?: string
  }) {
  const content = (
    <>
      {leading(icon, size)}
      {children}
    </>
  )
  const label = {
    "aria-label": ariaLabel,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
  }
  return (
    <span
      data-slot="input-chip"
      {...(!onClick && label)}
      data-selected={selected || undefined}
      className={cn(
        chipVariants({ variant, size }),
        "cursor-default gap-1 rounded-md motion-spring-shape before:hidden [&_[data-slot=chip-leading]]:text-current",
        onClick && "gap-0 px-0!",
        onClick && onRemove && "min-w-[88px]",
        (person || selected) && "rounded-(--chip-radius)",
        selected &&
          "border-transparent bg-secondary-container text-on-secondary-container [&_[data-slot=chip-leading]]:text-on-secondary-container",
        className
      )}
      {...props}
    >
      {onClick ? (
        <button
          type="button"
          {...label}
          onClick={onClick}
          className={cn(
            "state-layer m3-touch-target inline-flex h-full min-w-11 flex-1 cursor-pointer items-center justify-center gap-1 rounded-[inherit] px-4 focus-ring after:w-full",
            icon && "ps-2",
            onRemove && "rounded-e-none pe-1"
          )}
        >
          <Ripple />
          {content}
        </button>
      ) : (
        content
      )}
      {onRemove && (
        <button
          type="button"
          data-slot="chip-trailing"
          aria-label={removeLabel}
          onClick={onRemove}
          onKeyDown={(event) => {
            if (event.key === "Backspace" || event.key === "Delete") {
              event.preventDefault()
              if (!event.repeat) onRemove()
            }
          }}
          className={cn(
            "state-layer m3-touch-target relative inline-grid cursor-pointer place-items-center focus-ring",
            onClick
              ? "h-full w-11 rounded-[inherit] rounded-s-none after:w-full"
              : "-me-0.5 size-6 rounded-full after:left-[calc(50%-6px)] rtl:after:left-[calc(50%+6px)]"
          )}
        >
          <Ripple />
          <Icon name="close" size={iconSizeOf(size)} />
        </button>
      )}
    </span>
  )
}

export { Chip, FilterChip, InputChip, chipVariants }
