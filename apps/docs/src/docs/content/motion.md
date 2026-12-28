# Motion

M3E defines motion with **springs**. Each spring has a speed (fast, default, slow) and a type: **spatial** springs move things (position, size, shape) and may overshoot; **effects** springs change color and opacity and never overshoot.

## Utilities

| Class                                           | Use                                                                    |
| ----------------------------------------------- | ---------------------------------------------------------------------- |
| `motion-spatial-fast` · `-default` · `-slow`    | Position, size, shape                                                  |
| `motion-effects-fast` · `-default` · `-slow`    | Color, opacity                                                         |
| `transition-shape`                              | Corner radius, colors, elevation and size, each on the right spring    |
| `motion-popup`, `motion-menu`                   | Popups and menus (Base UI `data-starting-style` / `data-ending-style`) |
| `motion-dialog`, `motion-scrim`, `motion-sheet` | Dialog, its backdrop, side sheets                                      |

They set `transition-timing-function` and `transition-duration`; add the property yourself:

```tsx
<div className="translate-x-0 transition-transform motion-spatial-default data-open:translate-x-4">
  …
</div>
```

## How the Web curves are generated

`bun run gen:tokens` writes the [M3E Web motion conversion table](https://m3.material.io/styles/motion/overview/specs) to `packages/m3e/src/styles/m3e.generated.css`. Each spring role maps to a cubic Bézier curve and duration. CSS transitions do not preserve the velocity of a physical spring when interrupted.

| Spring                        | Expressive        | Standard          |
| ----------------------------- | ----------------- | ----------------- |
| Fast spatial                  | 350ms             | 350ms             |
| Default spatial               | 500ms             | 500ms             |
| Slow spatial                  | 650ms             | 750ms             |
| Fast / default / slow effects | 150 / 200 / 300ms | 150 / 200 / 300ms |

## Quick presses

Button and Toggle let their corners travel at least 75% of the way to the pressed shape before returning. Standard horizontal ButtonGroup and ToggleGroup items also wait for 75% of their width change. The item returns once both transitions reach the threshold. Connected groups and split buttons keep their existing release timing.

The threshold measures distance. For each scheme, `gen-tokens.ts` finds where the Bézier curve reaches `y = 0.75`, multiplies the corresponding `x` by the duration and rounds up to a whole millisecond.

| Generated token        | Transition                | Expressive | Standard |
| ---------------------- | ------------------------- | ---------- | -------- |
| `--m3-press-shape-min` | Corners (default effects) | 69ms       | 69ms     |
| `--m3-press-width-min` | Width (fast spatial)      | 68ms       | 72ms     |

On release, the control reads the elapsed time of the active CSS transitions once. The browser's animation timeline handles any remaining wait. If you override a curve or duration in CSS, update its matching minimum too.

## Expressive or standard

The motion scheme is chosen by `data-motion` on `<html>`:

```tsx
setTheme({ motion: "standard" }) // less bounce
```

Expressive is the default. Standard has less overshoot, a better fit for dense or data-heavy UI.

## Reduced motion

When `prefers-reduced-motion: reduce` is active, `m3e.css` shortens transitions and animations to `1ms`, removes indeterminate progress chase motion and checkbox exit delays, and disables smooth scrolling. Interactive helpers also honor it directly: `Ripple` collapses its grow duration to `1ms`, and standard `ButtonGroup` / `ToggleGroup` skip press width expansion.

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    transition-duration: 1ms !important;
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
  }
}
```
