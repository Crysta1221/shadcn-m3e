import type { ComponentProps } from "react"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/m3e/item"

export const meta = {
  title: "Custom link",
  description:
    "The link handles navigation. Passing interactive gives the row the same press feedback as a native link.",
  layout: "block",
}

function GuideLink({ children, ...props }: ComponentProps<"a">) {
  return (
    <a href="https://m3.material.io/components/lists/overview" {...props}>
      {children}
    </a>
  )
}

export default function Demo() {
  return (
    <Item interactive variant="outline" render={<GuideLink />}>
      <ItemContent>
        <ItemTitle>Material Design lists</ItemTitle>
        <ItemDescription>Read the guidelines for list items.</ItemDescription>
      </ItemContent>
    </Item>
  )
}
