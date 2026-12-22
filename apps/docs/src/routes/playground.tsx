import { createFileRoute } from "@tanstack/react-router"

import { Button } from "@/components/m3e/button"
import { Icon } from "@/components/m3e/icon"
import { PLAYGROUND_ORIGIN } from "@/docs/site"

export const Route = createFileRoute("/playground")({
  component: PlaygroundPage,
})

function PlaygroundPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-start gap-4 px-6 py-12">
      <h1 className="text-headline-large text-on-surface">Playground</h1>
      <p className="text-body-large text-on-surface-variant">
        Sketch a screen, then copy it as shadcn M3E code or as a prompt.
      </p>
      <Button
        nativeButton={false}
        render={
          <a
            aria-label="Open Playground in a new tab"
            href={PLAYGROUND_ORIGIN}
            target="_blank"
            rel="noopener noreferrer"
          />
        }
      >
        <Icon name="open_in_new" />
        Open in a new tab
      </Button>
    </div>
  )
}
