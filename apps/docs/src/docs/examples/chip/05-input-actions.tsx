import * as React from "react"
import { Button } from "@/components/m3e/button"
import { InputChip } from "@/components/m3e/chip"

export const meta = {
  title: "Two actions on one chip",
  description:
    "Select Sam to see the email address. Tab to the remove button and press Delete to remove Sam.",
}

export default function Demo() {
  const [removed, setRemoved] = React.useState(false)
  const [showEmail, setShowEmail] = React.useState(false)
  const container = React.useRef<HTMLDivElement>(null)
  const wasRemoved = React.useRef(removed)

  // Move focus to the replacement action only after a removal or restore.
  React.useLayoutEffect(() => {
    if (wasRemoved.current === removed) return
    wasRemoved.current = removed
    container.current?.querySelector("button")?.focus()
  }, [removed])

  return (
    <div ref={container}>
      {removed ? (
        <Button variant="text" onClick={() => setRemoved(false)}>
          Restore Sam
        </Button>
      ) : (
        <InputChip
          person
          icon="person"
          aria-label={
            showEmail ? "sam@example.com, show name" : "Sam, show email"
          }
          onClick={() => setShowEmail(!showEmail)}
          removeLabel="Remove Sam"
          onRemove={() => {
            setShowEmail(false)
            setRemoved(true)
          }}
        >
          {showEmail ? "sam@example.com" : "Sam"}
        </InputChip>
      )}
    </div>
  )
}
