import * as React from "react"

import { InputChip } from "@/components/m3e/chip"

export const meta = {
  title: "Input chips",
  description:
    "Focus a remove button and press Delete or Backspace. Focus moves to the next chip when available.",
}

const initial = ["Kyoto", "Osaka", "Nara"]

export default function Demo() {
  const [tags, setTags] = React.useState(initial)
  const list = React.useRef<HTMLDivElement>(null)
  const focusIndex = React.useRef<number | null>(null)

  React.useLayoutEffect(() => {
    if (focusIndex.current === null) return
    const buttons = list.current?.querySelectorAll("button")
    buttons?.[
      Math.min(focusIndex.current, Math.max(0, tags.length - 1))
    ]?.focus()
    focusIndex.current = null
  }, [tags])

  return (
    <div ref={list} className="flex flex-wrap gap-2">
      {tags.map((t, index) => (
        <InputChip
          key={t}
          icon="location_on"
          removeLabel={`Remove ${t}`}
          onRemove={() => {
            focusIndex.current = index
            setTags(tags.filter((tag) => tag !== t))
          }}
        >
          {t}
        </InputChip>
      ))}
      {!tags.length && (
        <button
          type="button"
          className="text-primary focus-ring"
          onClick={() => {
            focusIndex.current = 0
            setTags(initial)
          }}
        >
          Restore cities
        </button>
      )}
    </div>
  )
}
