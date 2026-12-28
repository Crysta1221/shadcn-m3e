import * as React from "react"
import { cn } from "@/lib/m3e/cn"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MoreHorizIcon,
} from "@/components/m3e/symbols"

import {
  Button,
  buttonVariants,
  type ButtonProps,
} from "@/components/m3e/button"
import { Ripple } from "@/components/m3e/ripple"

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  )
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  )
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

type PaginationLinkProps = {
  isActive?: boolean
} & Pick<ButtonProps, "size"> &
  React.ComponentProps<"a">

function PaginationLink({
  className,
  children,
  isActive,
  size = "icon",
  href,
  onClick,
  onKeyDown,
  ...props
}: PaginationLinkProps) {
  const variant = isActive ? "outline" : "ghost"
  const disabled =
    props["aria-disabled"] === true || props["aria-disabled"] === "true"

  // Keep the anchor ref and event types, but let Base UI handle keyboard
  // activation for in-place page changes that have no URL.
  if (href == null && onClick) {
    return (
      <Button
        nativeButton={false}
        disabled={disabled}
        variant={variant}
        size={size}
        className={className}
        data-slot="pagination-link"
        data-active={isActive}
        aria-current={isActive ? "page" : undefined}
        render={
          <a
            role="button"
            tabIndex={disabled ? -1 : 0}
            onClick={disabled ? undefined : onClick}
            onKeyDown={onKeyDown}
            {...props}
          />
        }
      >
        {children}
      </Button>
    )
  }

  return (
    <a
      href={disabled ? undefined : href}
      role={disabled ? "link" : undefined}
      onClick={disabled ? (event) => event.preventDefault() : onClick}
      onKeyDown={(event) => {
        if (disabled && event.key === "Enter") event.preventDefault()
        else onKeyDown?.(event)
      }}
      aria-current={isActive ? "page" : undefined}
      data-slot="pagination-link"
      data-active={isActive}
      data-variant={variant}
      data-size={size}
      data-shape="round"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      <Ripple />
      {children}
    </a>
  )
}

function PaginationPrevious({
  className,
  text = "Previous",
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink
      aria-label="Go to previous page"
      size="default"
      className={cn("pl-2!", className)}
      {...props}
    >
      <ChevronLeftIcon data-icon="inline-start" />
      <span className="hidden sm:block">{text}</span>
    </PaginationLink>
  )
}

function PaginationNext({
  className,
  text = "Next",
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink
      aria-label="Go to next page"
      size="default"
      className={cn("pr-2!", className)}
      {...props}
    >
      <span className="hidden sm:block">{text}</span>
      <ChevronRightIcon data-icon="inline-end" />
    </PaginationLink>
  )
}

function PaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn(
        "flex size-9 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <MoreHorizIcon />
      <span className="sr-only">More pages</span>
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
