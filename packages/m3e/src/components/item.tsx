import * as React from "react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/m3e/cn"

import { Ripple } from "@/components/m3e/ripple"
import { Separator } from "@/components/m3e/separator"

function ItemGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="item-group"
      className={cn(
        "group/item-group flex w-full flex-col gap-4 has-data-[size=sm]:gap-2.5 has-data-[size=xs]:gap-2 has-data-[variant=segmented]:gap-0.5",
        className
      )}
      {...props}
    />
  )
}

function ItemSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="item-separator"
      orientation="horizontal"
      className={cn("my-2", className)}
      {...props}
    />
  )
}

const itemVariants = cva(
  "group/item relative flex w-full flex-wrap items-center rounded-lg border text-body-large text-on-surface focus-ring-inset transition-shape focus-visible:rounded-lg data-[selected]:not-data-[selected=false]:bg-secondary-container data-[selected]:not-data-[selected=false]:text-on-secondary-container m3-disabled:cursor-default m3-disabled:opacity-38",
  {
    variants: {
      variant: {
        default: "rounded-none border-transparent",
        outline: "border-outline-variant",
        muted: "border-transparent bg-surface-container",
        /* Compose ListItem.kt uses FastSpatial for segmented rows: 4dp items with 16dp ends; hover → 12dp, press/select → 16dp */
        segmented:
          "rounded-(--item-radius,var(--radius-xs)) border-transparent bg-surface motion-spring-shape first:rounded-t-lg last:rounded-b-lg only:rounded-lg not-m3-disabled:hover:[--item-radius:var(--radius-md)] has-focus-visible:rounded-lg data-press:rounded-lg data-[selected]:not-data-[selected=false]:rounded-lg",
      },
      size: {
        default:
          "min-h-14 gap-3 px-4 py-2.5 has-data-[slot=item-description]:min-h-18",
        sm: "min-h-12 gap-3 px-3 py-2",
        xs: "gap-2.5 px-3 py-2.5 in-data-[slot=dropdown-menu-content]:p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Item({
  className,
  variant = "default",
  size = "default",
  render,
  interactive,
  children,
  ...props
}: useRender.ComponentProps<"div"> &
  VariantProps<typeof itemVariants> & {
    /** Enable press feedback for custom interactive render targets. */
    interactive?: boolean
  }) {
  const element = React.isValidElement<React.HTMLProps<HTMLElement>>(render)
    ? render
    : null
  const actionable =
    interactive ||
    props.onClick ||
    element?.props.onClick ||
    element?.type === "button" ||
    (element?.type === "a" && element.props.href != null)
  const ownsChildren = element && "children" in element.props
  // Keep the child slot stable when press feedback is added or removed.
  const body = ownsChildren ? element.props.children : children
  const content =
    !actionable && body == null ? undefined : (
      <>
        {actionable && <Ripple />}
        {body}
      </>
    )
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          itemVariants({ variant, size }),
          actionable && "state-layer cursor-pointer",
          className
        ),
        children: content,
      },
      props
    ),
    render: ownsChildren ? React.cloneElement(element, {}, content) : render,
    state: {
      slot: "item",
      variant,
      size,
    },
  })
}

const itemMediaVariants = cva(
  "flex shrink-0 items-center justify-center gap-2 text-on-surface-variant group-has-data-[slot=item-description]/item:translate-y-0.5 group-has-data-[slot=item-description]/item:self-start group-[[data-selected]:not([data-selected=false])]/item:text-on-secondary-container [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        icon: "[&_svg:not([class*='size-'])]:size-6 group-data-[variant=segmented]/item:[&_svg:not([class*='size-'])]:size-5",
        image:
          "size-14 overflow-hidden rounded-none group-data-[size=sm]/item:size-10 group-data-[size=xs]/item:size-6 group-data-[size=xs]/item:rounded-md group-data-[variant=segmented]/item:rounded-sm [&_img]:size-full [&_img]:object-cover",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function ItemMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof itemMediaVariants>) {
  return (
    <div
      data-slot="item-media"
      data-variant={variant}
      className={cn(itemMediaVariants({ variant, className }))}
      {...props}
    />
  )
}

function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-content"
      className={cn(
        "flex flex-1 flex-col gap-1 group-data-[size=xs]/item:gap-0.5 [&+[data-slot=item-content]]:flex-none",
        className
      )}
      {...props}
    />
  )
}

function ItemTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-title"
      className={cn(
        "line-clamp-1 flex w-fit items-center gap-2 text-body-large underline-offset-4",
        className
      )}
      {...props}
    />
  )
}

function ItemDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="item-description"
      className={cn(
        "line-clamp-2 text-left text-body-medium text-on-surface-variant group-[[data-selected]:not([data-selected=false])]/item:text-on-secondary-container [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className
      )}
      {...props}
    />
  )
}

function ItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-actions"
      className={cn("flex items-center gap-2", className)}
      {...props}
    />
  )
}

function ItemHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-header"
      className={cn(
        "flex basis-full items-center justify-between gap-2",
        className
      )}
      {...props}
    />
  )
}

function ItemFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-footer"
      className={cn(
        "flex basis-full items-center justify-between gap-2",
        className
      )}
      {...props}
    />
  )
}

export {
  Item,
  ItemMedia,
  ItemContent,
  ItemActions,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
  ItemDescription,
  ItemHeader,
  ItemFooter,
}
