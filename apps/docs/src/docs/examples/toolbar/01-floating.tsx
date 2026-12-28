import { Button } from "@/components/m3e/button"
import { Icon } from "@/components/m3e/icon"
import { FloatingToolbar } from "@/components/m3e/toolbar"
import { Toggle } from "@/components/m3e/toggle"

export const meta = {
  title: "Standard, vibrant and vertical",
  description:
    "Use Left and Right in a horizontal toolbar or Up and Down in a vertical toolbar.",
}

export default function Demo() {
  return (
    <>
      <FloatingToolbar aria-label="Formatting">
        <Button variant="text" size="icon" aria-label="Undo">
          <Icon name="undo" />
        </Button>
        <Button variant="text" size="icon" aria-label="Redo">
          <Icon name="redo" />
        </Button>
        <Toggle aria-label="Bold" defaultPressed>
          <Icon name="format_bold" />
        </Toggle>
        <Toggle aria-label="Italic">
          <Icon name="format_italic" />
        </Toggle>
      </FloatingToolbar>
      <FloatingToolbar aria-label="Formatting" variant="vibrant">
        <Button variant="text" size="icon" aria-label="Undo">
          <Icon name="undo" />
        </Button>
        <Toggle aria-label="Bold" defaultPressed>
          <Icon name="format_bold" />
        </Toggle>
      </FloatingToolbar>
      <FloatingToolbar aria-label="Formatting" orientation="vertical">
        <Button variant="text" size="icon" aria-label="Undo">
          <Icon name="undo" />
        </Button>
        <Button variant="text" size="icon" aria-label="Redo">
          <Icon name="redo" />
        </Button>
      </FloatingToolbar>
    </>
  )
}
