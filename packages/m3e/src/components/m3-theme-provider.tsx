// The registry ships the provider and its context hooks together.
/* eslint-disable react-refresh/only-export-components */
import * as React from "react"

import {
  BASELINE_SEED,
  isContrastLevel,
  isHexColor,
  isOneOf,
  SCHEME_VARIANTS,
  SPEC_VERSIONS,
  themeCss,
  type ContrastLevel,
  type SchemeSource,
  type SchemeVariant,
  type SpecVersion,
} from "@/lib/m3e/color"

export type MotionScheme = "expressive" | "standard"

export type M3Theme = {
  source: SchemeSource
  variant: SchemeVariant
  contrast: ContrastLevel
  /** color spec for dynamic schemes (Compose uses 2021) */
  spec: SpecVersion
  motion: MotionScheme
  /** multiplies every corner radius: 0.35 ≈ square, 1 = M3, 1.6 ≈ round */
  shapeScale: number
}

export const DEFAULT_M3_THEME: M3Theme = {
  source: { primary: BASELINE_SEED },
  variant: "baseline",
  contrast: "standard",
  spec: "2021",
  motion: "expressive",
  shapeScale: 1,
}

type M3ThemeContextValue = {
  theme: M3Theme
  /** change any part of the theme; the CSS variables follow at once */
  updateTheme: (patch: Partial<M3Theme>) => void
  /**
   * Theme from one seed color (`#RRGGBB`). Keeps the current variant unless it
   * is `baseline` or `image`, which need more than a seed: those become
   * `tonalSpot`.
   */
  setSeedColor: (hex: string, patch?: Partial<M3Theme>) => void
  /** back to `defaultTheme` and forget the saved one */
  resetTheme: () => void
  /** the CSS this theme writes, ready to paste into a stylesheet */
  css: string
}

const M3ThemeContext = React.createContext<
  | {
      api: M3ThemeContextValue
      beginColorSelection: () => AbortSignal
    }
  | undefined
>(undefined)

const STYLE_ID = "m3-theme"

function load(key: string | null, fallback: M3Theme): M3Theme | null {
  if (key === null) return null
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== "object" || parsed === null) return null
    const t = { ...fallback, ...parsed }
    let source = fallback.source
    if (isHexColor(t.source?.primary)) {
      source = { primary: t.source.primary }
      for (const name of ["secondary", "tertiary", "neutral"] as const) {
        const swatch = t.source[name]
        if (isHexColor(swatch)) source[name] = swatch
      }
    }
    return {
      source,
      variant: isOneOf(SCHEME_VARIANTS, t.variant)
        ? t.variant
        : fallback.variant,
      spec: isOneOf(SPEC_VERSIONS, t.spec) ? t.spec : fallback.spec,
      contrast: isContrastLevel(t.contrast) ? t.contrast : fallback.contrast,
      motion: isOneOf(["expressive", "standard"], t.motion)
        ? t.motion
        : fallback.motion,
      shapeScale:
        Number.isFinite(t.shapeScale) && t.shapeScale >= 0
          ? t.shapeScale
          : fallback.shapeScale,
    }
  } catch {
    return null
  }
}

export type M3ThemeProviderProps = {
  children: React.ReactNode
  /** the theme before the user changes anything (and after `resetTheme`) */
  defaultTheme?: Partial<M3Theme>
  /** localStorage key for the chosen theme */
  storageKey?: string
  /** remember the chosen theme in localStorage (default true) */
  persist?: boolean
}

/**
 * Generates the M3 color scheme (light + dark) for the current theme and writes
 * it to a `<style>` tag, plus the motion scheme and shape scale on `<html>`.
 * Light/dark itself is switched by the `.dark` class (see ColorModeProvider).
 *
 * The style tag is written before the browser paints, so a saved theme does
 * not flash the baseline colors first.
 */
export function M3ThemeProvider({
  children,
  defaultTheme,
  storageKey = "m3-theme",
  persist = true,
}: M3ThemeProviderProps) {
  const defaults = React.useMemo<M3Theme>(
    () => ({ ...DEFAULT_M3_THEME, ...defaultTheme }),
    // Inline defaults may change identity on every render with identical values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(defaultTheme)]
  )
  // Keep the last edit bound to its original storage key even when React
  // batches it with a change of account. A new visit loads a fresh snapshot.
  const key = persist ? storageKey : null
  const [scope, setScope] = React.useState(() => ({ key }))
  if (scope.key !== key) setScope({ key })
  // A reset can run in a child layout effect before an older edit is written.
  const resets = React.useRef(new WeakMap<typeof scope, number>())
  const [choice, setChoice] = React.useState<{
    scope: typeof scope
    saved: M3Theme | null
    revision?: number
  } | null>(null)
  const saved = choice?.scope === scope ? choice.saved : null
  const theme = saved ?? defaults

  // Hydrate the server defaults, then load before paint. A child layout
  // effect may already have queued an edit or reset for this visit.
  React.useLayoutEffect(() => {
    if (choice?.scope === scope) return
    const initial = load(scope.key, defaults)
    setChoice((prev) =>
      prev?.scope === scope ? prev : { scope, saved: initial }
    )
  }, [choice, scope, defaults])

  const css = React.useMemo(
    () =>
      themeCss({
        source: theme.source,
        variant: theme.variant,
        contrast: theme.contrast,
        spec: theme.spec,
      }),
    [theme.source, theme.variant, theme.contrast, theme.spec]
  )

  // A document has one root theme. M3ThemeScope handles subtree colors.
  React.useLayoutEffect(() => {
    const existing = document.getElementById(STYLE_ID)
    const style = existing ?? document.createElement("style")
    const previous = style.textContent
    if (!existing) {
      style.id = STYLE_ID
      document.head.appendChild(style)
    }
    style.textContent = css
    return () => {
      if (style.textContent !== css) return
      if (existing) style.textContent = previous
      else style.remove()
    }
  }, [css])

  React.useLayoutEffect(() => {
    const root = document.documentElement
    const oldMotion = root.dataset.motion
    const shapeKey = "--md-sys-shape-scale"
    const scale = String(theme.shapeScale)
    const previous = root.style.getPropertyValue(shapeKey)
    const priority = root.style.getPropertyPriority(shapeKey)
    root.dataset.motion = theme.motion
    root.style.setProperty(shapeKey, scale)
    return () => {
      if (root.dataset.motion === theme.motion) {
        if (oldMotion === undefined) delete root.dataset.motion
        else root.dataset.motion = oldMotion
      }
      if (root.style.getPropertyValue(shapeKey) === scale) {
        root.style.setProperty(shapeKey, previous, priority)
      }
    }
  }, [theme.motion, theme.shapeScale])

  React.useEffect(() => {
    if (
      !choice?.saved ||
      choice.scope.key === null ||
      choice.revision !== (resets.current.get(choice.scope) ?? 0)
    )
      return
    try {
      localStorage.setItem(choice.scope.key, JSON.stringify(choice.saved))
    } catch {
      // Storage may be full or blocked. The theme still applies.
    }
  }, [choice])

  const active = React.useRef<typeof scope | null>(null)
  const selection = React.useRef<AbortController | null>(null)
  // Publish the committed scope before child layout effects can start a selection.
  React.useInsertionEffect(() => {
    active.current = scope
    return () => {
      active.current = null
    }
  }, [scope])
  // Abort listeners can update React state, which insertion effects forbid.
  React.useLayoutEffect(() => {
    return () => {
      selection.current?.abort()
      selection.current = null
    }
  }, [scope])
  const beginColorSelection = React.useCallback(() => {
    if (active.current !== scope) return AbortSignal.abort()
    selection.current?.abort()
    selection.current = new AbortController()
    return selection.current.signal
  }, [scope])

  const edit = React.useCallback(
    (change: (prev: M3Theme) => M3Theme, replaceColor = true) => {
      if (active.current !== scope) return
      if (replaceColor) selection.current?.abort()
      const revision = resets.current.get(scope) ?? 0
      setChoice((prev) => {
        const current =
          prev?.scope === scope ? prev.saved : load(scope.key, defaults)
        return { scope, saved: change(current ?? defaults), revision }
      })
    },
    [scope, defaults]
  )

  const updateTheme = React.useCallback(
    (patch: Partial<M3Theme>) => {
      edit(
        (prev) => ({ ...prev, ...patch }),
        Boolean(patch.source || patch.variant)
      )
    },
    [edit]
  )

  const setSeedColor = React.useCallback(
    (hex: string, patch?: Partial<M3Theme>) => {
      if (!isHexColor(hex)) return
      edit((prev) => {
        const variant =
          prev.variant === "baseline" || prev.variant === "image"
            ? "tonalSpot"
            : prev.variant
        return { ...prev, source: { primary: hex }, variant, ...patch }
      })
    },
    [edit]
  )

  const resetTheme = React.useCallback(() => {
    if (active.current !== scope) return
    selection.current?.abort()
    resets.current.set(scope, (resets.current.get(scope) ?? 0) + 1)
    // The same action can unmount the provider before its effects run.
    if (scope.key !== null) {
      try {
        localStorage.removeItem(scope.key)
      } catch {
        // Blocked storage must not prevent the in-memory reset.
      }
    }
    setChoice({ scope, saved: null })
  }, [scope])

  const value = React.useMemo(
    () => ({
      beginColorSelection,
      api: { theme, updateTheme, setSeedColor, resetTheme, css },
    }),
    [beginColorSelection, theme, updateTheme, setSeedColor, resetTheme, css]
  )

  return (
    <M3ThemeContext.Provider value={value}>{children}</M3ThemeContext.Provider>
  )
}

/** @internal Shared with the optional image picker. */
export function useThemeContext() {
  const ctx = React.useContext(M3ThemeContext)
  if (!ctx) throw new Error("useM3Theme must be used within an M3ThemeProvider")
  return ctx
}

export function useM3Theme() {
  return useThemeContext().api
}
