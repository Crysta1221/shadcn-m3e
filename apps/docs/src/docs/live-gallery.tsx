import * as React from "react"
import { M3eProvider } from "@/components/m3e/m3e-provider"
import { PortalContainer } from "@/components/m3e/portal-container"
import { TooltipProvider } from "@/components/m3e/tooltip"
import { Toaster } from "@/components/m3e/sonner"
import { Icon } from "@/components/m3e/icon"
import { DOCS, CATEGORIES } from "./registry"
import type { ExampleMeta } from "./examples"
import styles from "./live-gallery.css?inline"

type Sample = { default: React.ComponentType; meta: ExampleMeta }

// Keep the preview dependency graph separate from the docs' raw source loader.
const examples = import.meta.glob<Sample>("./examples/*/*.tsx")
const samples = new Map<string, Array<() => Promise<Sample>>>()
for (const path of Object.keys(examples).toSorted()) {
  const slug = path.split("/")[2]
  const group = samples.get(slug) ?? []
  group.push(examples[path])
  samples.set(slug, group)
}
samples.set("sidebar", [() => import("./showcases/01-sidebar-layout")])

// eslint-disable-next-line react-refresh/only-export-components -- catalog metadata is imported alongside the preview adapter
export const catalog = CATEGORIES.flatMap((category) =>
  DOCS.filter((doc) => doc.category === category).map(
    ({ slug, name, icon }) => {
      const loaders = samples.get(slug)
      if (!loaders?.length) throw new Error("Missing example for " + slug)
      return {
        slug,
        name,
        category,
        icon,
        count: loaders.length,
        Preview: React.lazy(async () => {
          const demos = await Promise.all(loaders.map((load) => load()))
          return {
            default: function Examples() {
              return (
                <>
                  {demos.map(({ default: Demo, meta }, i) => (
                    <section
                      key={i}
                      data-example={i}
                      className="flex min-w-0 flex-col gap-3"
                    >
                      <h2 className="text-title-medium text-on-surface">
                        {meta.title}
                      </h2>
                      <div className="min-w-0 rounded-xl border border-outline-variant bg-surface-container-lowest">
                        {meta.frame ? (
                          <Frame height={meta.frame}>
                            <Demo />
                          </Frame>
                        ) : (
                          <div
                            className={
                              meta.layout === "block"
                                ? "overflow-x-auto p-5"
                                : "flex min-h-32 flex-wrap items-center justify-center gap-4 p-5"
                            }
                          >
                            <Demo />
                          </div>
                        )}
                      </div>
                    </section>
                  ))}
                </>
              )
            },
          }
        }),
      }
    }
  )
)

function Frame({
  children,
  height,
}: {
  children: React.ReactNode
  height: number
}) {
  const [container, setContainer] = React.useState<HTMLDivElement | null>(null)
  return (
    <div
      ref={setContainer}
      style={{ height }}
      className="relative isolate translate-z-0 overflow-hidden rounded-xl"
    >
      <PortalContainer container={container}>{children}</PortalContainer>
    </div>
  )
}

export function GalleryIcon({ name }: { name: string }) {
  return <Icon name={name} size={20} />
}

// External comparison hosts also run this adapter against the pinned upstream
// provider, which does not restore the document when the preview unmounts.
export function GalleryProvider({ children }: { children: React.ReactNode }) {
  React.useInsertionEffect(() => {
    const root = document.documentElement
    const sheet = document.createElement("style")
    sheet.textContent = styles
    document.head.appendChild(sheet)
    const mode = root.dataset.motion
    const scale = root.style.getPropertyValue("--md-sys-shape-scale")
    const dark = root.classList.contains("dark")
    const light = root.classList.contains("light")
    const previous = document.getElementById("m3-theme")
    const css = previous?.textContent
    return () => {
      sheet.remove()
      if (previous) previous.textContent = css ?? ""
      else document.getElementById("m3-theme")?.remove()
      if (mode === undefined) delete root.dataset.motion
      else root.dataset.motion = mode
      root.style.setProperty("--md-sys-shape-scale", scale)
      root.classList.toggle("light", light)
      root.classList.toggle("dark", dark)
    }
  }, [])
  return (
    <M3eProvider
      theme={{ persist: false }}
      colorMode={{
        storageKey: "m3-gallery-mode",
        toggleKey: false,
        // Remounting a preview must not pause transitions across the host document.
        disableTransitionOnChange: false,
      }}
    >
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster />
    </M3eProvider>
  )
}
