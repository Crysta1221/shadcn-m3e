// The registry ships the provider and its context hook together.
/* eslint-disable react-refresh/only-export-components */
import * as React from "react"

/** What the user chose. `system` follows the OS. */
export type ColorMode = "light" | "dark" | "system"
/** What is on screen: `system` resolved to light or dark. */
export type ResolvedColorMode = "light" | "dark"

export type ColorModeProviderProps = {
  children: React.ReactNode
  /** the mode before the user chooses one (default `system`) */
  defaultMode?: ColorMode
  /** localStorage key of the chosen mode. index.html reads it before paint */
  storageKey?: string
  /** no transitions while the colors swap, so nothing animates through gray */
  disableTransitionOnChange?: boolean
  /** key that toggles light/dark outside text fields; `false` turns it off */
  toggleKey?: string | false
}

type ColorModeContextValue = {
  /** the chosen mode, possibly `system` */
  mode: ColorMode
  /** light or dark, whatever is on screen right now */
  resolvedMode: ResolvedColorMode
  setMode: (mode: ColorMode) => void
  /** light ↔ dark (from `system`, goes to the opposite of the OS) */
  toggleMode: () => void
}

const DARK_QUERY = "(prefers-color-scheme: dark)"
const MODES: readonly ColorMode[] = ["light", "dark", "system"]

const ColorModeContext = React.createContext<ColorModeContextValue | undefined>(
  undefined
)

const isColorMode = (value: string | null): value is ColorMode =>
  MODES.some((m) => m === value)

const systemMode = (): ResolvedColorMode =>
  window.matchMedia(DARK_QUERY).matches ? "dark" : "light"

const resolve = (mode: ColorMode): ResolvedColorMode =>
  mode === "system" ? systemMode() : mode

const opposite = (mode: ResolvedColorMode): ResolvedColorMode =>
  mode === "dark" ? "light" : "dark"

function readMode(key: string, fallback: ColorMode): ColorMode {
  try {
    const stored = localStorage.getItem(key)
    return isColorMode(stored) ? stored : fallback
  } catch {
    return fallback
  }
}

function writeMode(key: string, mode: ColorMode) {
  try {
    localStorage.setItem(key, mode)
  } catch {
    // storage may be blocked: the mode still applies
  }
}

/** Suspends CSS transitions; call the returned function to bring them back. */
function pauseTransitions() {
  const style = document.createElement("style")
  style.textContent =
    "*,*::before,*::after{-webkit-transition:none!important;transition:none!important}"
  document.head.appendChild(style)

  return () => {
    // force a style flush, then lift the pause after the new colors painted
    window.getComputedStyle(document.body)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => style.remove())
    })
  }
}

function isTextEntry(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest("input, textarea, select, [contenteditable='true']") !==
        null)
  )
}

/**
 * Light / dark / system. Puts `light` or `dark` on `<html>` as a class; every
 * M3 color role follows it. Which colors those roles have is the job of
 * `M3ThemeProvider`.
 */
export function ColorModeProvider({
  children,
  defaultMode = "system",
  storageKey = "color-mode",
  disableTransitionOnChange = true,
  toggleKey = "d",
}: ColorModeProviderProps) {
  // Hydrate with the same snapshot as the server. Leave the pre-paint class
  // alone until the browser preference has been read.
  const [scope, setScope] = React.useState(() => ({ key: storageKey }))
  if (scope.key !== storageKey) setScope({ key: storageKey })
  const active = React.useRef<typeof scope | null>(null)
  // Publish each visit before child layout effects, including a return to A.
  React.useInsertionEffect(() => {
    active.current = scope
    return () => {
      active.current = null
    }
  }, [scope])
  const [choice, setChoice] = React.useState<{
    scope: typeof scope
    mode: ColorMode
  } | null>(null)
  const preference = choice?.scope === scope ? choice.mode : null
  const mode = preference ?? defaultMode
  const [resolvedMode, setResolvedMode] = React.useState<ResolvedColorMode>(
    defaultMode === "dark" ? "dark" : "light"
  )

  const setMode = React.useCallback(
    (next: ColorMode) => {
      if (active.current !== scope) return
      writeMode(scope.key, next)
      setChoice({ scope, mode: next })
    },
    [scope]
  )

  const toggleMode = React.useCallback(() => {
    if (active.current !== scope) return
    // A child's layout effect can toggle before this provider reads storage.
    const current = preference ?? readMode(scope.key, defaultMode)
    setMode(opposite(resolve(current)))
  }, [preference, scope, defaultMode, setMode])

  React.useLayoutEffect(() => {
    const classes = document.documentElement.classList
    const light = classes.contains("light")
    const dark = classes.contains("dark")
    return () => {
      classes.toggle("light", light)
      classes.toggle("dark", dark)
    }
  }, [])

  // put the resolved mode on <html>, and follow the OS while mode is `system`
  React.useLayoutEffect(() => {
    const selected = preference ?? readMode(scope.key, defaultMode)
    const apply = () => {
      const next = resolve(selected)
      const root = document.documentElement
      if (
        !root.classList.contains(next) ||
        root.classList.contains(opposite(next))
      ) {
        const resume = disableTransitionOnChange ? pauseTransitions() : null
        root.classList.remove(opposite(next))
        root.classList.add(next)
        resume?.()
      }
      if (preference === null) {
        // A child layout effect can choose a mode even if storage is blocked.
        setChoice((prev) =>
          prev?.scope === scope ? prev : { scope, mode: selected }
        )
      }
      setResolvedMode(next)
    }
    apply()

    if (selected !== "system") return undefined
    const query = window.matchMedia(DARK_QUERY)
    query.addEventListener("change", apply)
    return () => query.removeEventListener("change", apply)
  }, [preference, defaultMode, scope, disableTransitionOnChange])

  React.useEffect(() => {
    if (toggleKey === false) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      if (isTextEntry(event.target)) return
      if (event.key.toLowerCase() !== toggleKey.toLowerCase()) return
      toggleMode()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [toggleKey, toggleMode])

  // another tab changed it
  React.useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (active.current !== scope || event.storageArea !== localStorage) return
      if (event.key !== null && event.key !== scope.key) return
      setChoice({
        scope,
        mode:
          event.key !== null && isColorMode(event.newValue)
            ? event.newValue
            : defaultMode,
      })
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [defaultMode, scope])

  const value = React.useMemo(
    () => ({ mode, resolvedMode, setMode, toggleMode }),
    [mode, resolvedMode, setMode, toggleMode]
  )

  return (
    <ColorModeContext.Provider value={value}>
      {children}
    </ColorModeContext.Provider>
  )
}

export function useColorMode() {
  const ctx = React.useContext(ColorModeContext)
  if (!ctx)
    throw new Error("useColorMode must be used within a ColorModeProvider")
  return ctx
}
