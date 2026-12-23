import * as React from "react"

import { useThemeContext } from "@/components/m3e/m3-theme-provider"
import {
  extractSwatches,
  resolveImage,
  sourceFromSwatches,
  type ImageSwatch,
  type ResolvedImage,
  type ThemeImage,
} from "@/lib/m3e/vibrant"

export type { ImageSwatch, ThemeImage }

/**
 * Theme from an image. The colors are picked with node-vibrant and become the
 * app's color scheme (variant `image`).
 *
 * Hand it the image as you have it: a `File` from an input or a drop, a `Blob`,
 * a URL, an `<img>`, a `<canvas>`, an `ImageBitmap` or `ImageData`. Nothing
 * needs converting first.
 *
 * ```tsx
 * const { applyImage, preview, loading, error } = useImageTheme()
 * <input type="file" accept="image/*" onChange={(e) => applyImage(e.target.files![0])} />
 * ```
 */
export function useImageTheme() {
  const {
    api: { updateTheme },
    beginColorSelection,
  } = useThemeContext()
  const [swatches, setSwatches] = React.useState<ImageSwatch[]>([])
  const [preview, setPreview] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const mounted = React.useRef(false)
  const current = React.useRef<ResolvedImage | null>(null)
  const pending = React.useRef<(() => void) | null>(null)

  // Activity retains state and callbacks across cleanup. Invalidate the work
  // and clear only the preview URLs we own, keeping the extracted swatches.
  React.useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      pending.current?.()
      if (current.current) {
        current.current.release()
        current.current = null
        setPreview(null)
      }
    }
  }, [])

  /**
   * Returns the accepted selection, or null after failure or supersession.
   * Use the image's colors as the app theme. `primary` picks the seed
   * (`#RRGGBB`, usually one of the swatches) instead of the Vibrant swatch.
   */
  const applyImage = React.useCallback(
    async (image: ThemeImage, options: { primary?: string } = {}) => {
      if (!mounted.current) return null
      const signal = beginColorSelection()
      if (signal.aborted) return null
      let candidate: ResolvedImage | undefined
      const finish = () => {
        if (pending.current === finish) {
          signal.removeEventListener("abort", finish)
          candidate?.release()
          pending.current = null
          setLoading(false)
        }
      }
      pending.current = finish
      const active = () => pending.current === finish && !signal.aborted
      signal.addEventListener("abort", finish, { once: true })
      setLoading(true)
      setError(null)
      try {
        candidate = await resolveImage(image)
        if (!active()) {
          candidate.release()
          return null
        }
        const found = await extractSwatches(candidate.src)
        if (!active()) return null
        const source = sourceFromSwatches(found, options.primary)
        if (!source) throw new Error("No colors found in that image")

        // Reapplying our own preview borrows the URL from the original handle.
        if (current.current?.previewUrl !== candidate.previewUrl) {
          current.current?.release()
          current.current = candidate.owned ? candidate : null
        }
        setPreview(candidate.previewUrl)
        candidate = undefined
        setSwatches(found)
        updateTheme({ source, variant: "image" })
        return { swatches: found, source }
      } catch (e) {
        if (active())
          setError(
            e instanceof Error
              ? e.message
              : "Couldn't read colors from that image"
          )
        return null
      } finally {
        finish()
      }
    },
    [beginColorSelection, updateTheme]
  )

  /** switch the seed to another swatch of the last image */
  const pickSwatch = React.useCallback(
    (hex: string) => {
      const source = sourceFromSwatches(swatches, hex)
      if (source) updateTheme({ source, variant: "image" })
      return source
    },
    [updateTheme, swatches]
  )

  return { applyImage, pickSwatch, swatches, preview, loading, error }
}
