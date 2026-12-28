# States & ripple

Interactive M3 components show state with an overlay of their content color — the **state layer** — and the pointer press with a **ripple**.

## State layer

| State   | Opacity |
| ------- | ------- |
| Hover   | 8%      |
| Focus   | 10%     |
| Pressed | 10%     |
| Dragged | 16%     |

Add `state-layer` to any interactive element. It draws the overlay with `currentColor` and follows the element's corners:

```tsx
<button className="state-layer rounded-full bg-secondary-container px-4 py-2 text-on-secondary-container">
  Custom control
</button>
```

Use `state-layer-<color>` to overlay another color, and `state-layer-circle` for round layers on selection controls (checkbox, radio, switch).

## Focus ring

`focus-ring` draws the M3 focus indicator on keyboard focus only: a 3px `secondary` outline, 2px outside the element. `focus-ring-inset` draws it inside, for elements that are clipped or edge to edge.

## Pressed state

Components set `data-press` while a pointer or activation key is held. Release, cancellation, focus loss or a new press clears that state. Use `data-press` for styling. The ripple can finish after release. Synthetic clicks without a physical press still show a ripple.

```tsx
<button className="relative transition-shape rounded-full data-press:rounded-lg">
  <Ripple />
  Press me
</button>
```

On a quick tap, Button and Toggle can keep moving toward their pressed corners after `data-press` clears. Standard horizontal groups can also keep expanding the item. The temporary `data-press-shape` attribute lets each transition reach at least 75% of its travel before reversing. Clicks, selection and the state layer respond immediately. A longer press that has already reached the threshold needs no extra wait.

Cancellation, focus loss, disabling the control or starting a new press interrupts this feedback. Reduced motion skips the shape hold. The ripple runs independently. Space holds it until key release and Enter triggers it on click.

## Ripple

`Ripple` is a port of Material Web's `<md-ripple>`. A soft-edged circle starts at the press position, grows past the corners as it travels to the centre (450ms), fades in over 105ms and fades out over 375ms.

The 225ms minimum starts when the ripple appears. Release after 30ms and the ripple waits another 195ms before fading out. Release after 225ms or more and the fade starts immediately. Reduced motion shortens the animations but keeps the same minimum.

On touch, the ripple waits up to 150ms to avoid flashing during a scroll. This delay does not count toward the minimum. A quick tap starts the ripple on release. Cancelling the touch during the delay skips it entirely.

When a control becomes the current destination or active tab, the ripple can fade early to make the new state clear.

```tsx
import { Ripple } from "@/components/m3e/ripple"

;<button className="relative overflow-hidden rounded-full px-4 py-2">
  <Ripple />
  Label
</button>
```

The ripple attaches to its parent, so the parent needs `position: relative` and rounded corners; the ripple inherits the corners. Change its color with `ripple-<color>` on the parent:

```tsx
<button className="ripple-primary relative overflow-hidden">…</button>
```

> With a ripple inside, the ripple replaces the state layer's pressed overlay, as in Material Web. Hover and focus still use the state layer.

## Turning it off

`Button` takes `disableRipple`. Elsewhere, leave the `<Ripple />` out, or pass `<Ripple disabled />` to keep the pressed-state tracking without the animation.

## Interactive cards

`Card` gets a state layer, a ripple, an elevation change and a focus ring when it is `interactive`:

```tsx
<Card interactive tabIndex={0} onClick={open}>
  …
</Card>
```

If the card contains a `Button`, pressing the button gives feedback only on
the button. With `disableRipple`, its corners still change and the card stays
quiet. Pressing plain text or an icon on the card gives feedback on the card.
This applies to controls that track presses through `Ripple`. Events still
bubble, so handle the card's click separately if the two actions differ.
