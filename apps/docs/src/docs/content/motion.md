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

`bun run gen:tokens` writes the [Material Web conversion table](https://m3.material.io/styles/motion/overview/specs) to `packages/m3e/src/styles/m3e.generated.css`. Each spring role maps to a cubic Bézier curve and duration. CSS transitions do not preserve the velocity of a physical spring when interrupted.

| Spring                        | Expressive        | Standard          |
| ----------------------------- | ----------------- | ----------------- |
| Fast spatial                  | 350ms             | 350ms             |
| Default spatial               | 500ms             | 500ms             |
| Slow spatial                  | 650ms             | 750ms             |
| Fast / default / slow effects | 150 / 200 / 300ms | 150 / 200 / 300ms |

## Expressive or standard

The motion scheme is chosen by `data-motion` on `<html>`:

```tsx
setTheme({ motion: "standard" }) // less bounce
```

Expressive is the default. Standard has less overshoot, a better fit for dense or data-heavy UI.

## Reduced motion

Springs that overshoot are the first thing to remove for people who ask for less motion:

```css
@media (prefers-reduced-motion: reduce) {
  :root {
    --md-sys-motion-spring-fast-spatial: linear;
    --md-sys-motion-spring-default-spatial: linear;
    --md-sys-motion-spring-slow-spatial: linear;
  }
}
```
