# Material 3 Expressive design review

This review starts with the published Material 3 component specifications and
guidelines. Use [the AndroidX comparison](material-alignment.md) for choices
that the design pages leave open. Numbers in dp are compared with CSS pixels
at the default scale. Web targets, native gestures and custom variants still
need testing in their surrounding layout.

## Findings and fixes

1. **Press lifecycle, fixed.** [Applying states](https://m3.material.io/foundations/interaction/states/applying-states)
   allows a single pressed control in a layout. The guide does not prescribe an
   exact release timeout. Two successive taps on different buttons left both
   controls marked as pressed. Moving focus while holding Space could leave
   the first control pressed indefinitely. The button group also uses this
   attribute to decide which neighbor should grow.
   The working tree now releases the control on up, cancellation, blur or
   replacement. The [Material Web ripple](https://github.com/material-components/material-web/blob/main/ripple/internal/ripple.ts)
   keeps its independent visual lifetime. A short tap may reverse a shape
   transition before the pressed geometry is fully reached.
2. **Activation area, fixed.** Small buttons, toggles and interactive chips
   reserve space for a 48px activation area. The [chip](https://m3.material.io/components/chips/accessibility)
   remove action expands separately. Ancestor clipping or custom negative margins
   can still reduce the available area. Calendar day buttons stay within
   their column so a click cannot select a neighboring date.
3. **Split button, fixed.** Keyboard focus now morphs the seam. The closed
   arrow shifts toward the seam by 1, 1, 2, 3 or 6px for XS through XL.
4. **Primary tabs, fixed.** The rounded indicator follows label width with a
   2px inset per side and a 24px minimum. Secondary tabs retain full width.

## Motion and desktop behavior

[How motion works](https://m3.material.io/styles/motion/overview/how-it-works)
distinguishes geometry from effects and gives example mappings by scale.
The [Web conversion table](https://m3.material.io/styles/motion/overview/specs)
pairs cubic curves with durations for uninterrupted movement. It does not
guarantee velocity continuity during gestures or reversals.

The Eva catalog compares the unmodified library at `825afd9` with the
working tree, which uses Google's Web conversion by default and separates
press state from ripple timing. The conversion covers the six CSS motion
roles in each scheme. Timers for
ripple growth, delayed removal, sequencing and independent animations are
outside the conversion table. Reduced motion still takes precedence.

| Expressive role | Original | Web reference |
| --------------- | -------: | ------------: |
| Fast spatial    |    360ms |         350ms |
| Default spatial |    440ms |         500ms |
| Slow spatial    |    600ms |         650ms |
| Fast effects    |    150ms |         150ms |
| Default effects |    240ms |         200ms |
| Slow effects    |    330ms |         300ms |

## Component references

The 42 entries with component references in the site metadata use 34 distinct
families. This review also covers icon buttons and extended FABs. Multiple
references may inform a single catalog entry. Each row covers the listed
properties only. Keep indicates a compatible choice, Adapt a platform or
variant distinction, Review a context-dependent check and Fixed a corrected difference.

| Catalog entry               | Material 3                                                                                                                                                              | Result | Evidence and decision                                                                                                                                                                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| button, toggle              | [buttons](https://m3.material.io/components/buttons/specs) · [Guide](https://m3.material.io/components/buttons/guidelines)                                              | Keep   | Five button sizes use size-specific corners. XS and S share an 8dp pressed radius. The S inset is 16dp. Selection applies only to toggles.                                                                                                    |
| button, toggle              | [icon-buttons](https://m3.material.io/components/icon-buttons/specs) · [Guide](https://m3.material.io/components/icon-buttons/guidelines)                               | Fixed  | Small buttons and toggles reserve a 48px target. Glyphs retain their specified sizes.                                                                                                                                                         |
| toggle-group, button-group  | [button-groups](https://m3.material.io/components/button-groups/specs) · [Guide](https://m3.material.io/components/button-groups/guidelines)                            | Keep   | The first button sets default spacing and inner corners. Only standard groups redistribute width during a press. Reduced motion keeps intrinsic widths.                                                                                       |
| split-button                | [split-button](https://m3.material.io/components/split-button/specs) · [Guide](https://m3.material.io/components/split-button/guidelines)                               | Fixed  | Focus, hover and press morph the seam. The arrow recenters when open.                                                                                                                                                                         |
| fab                         | [floating-action-button](https://m3.material.io/components/floating-action-button/specs) · [Guide](https://m3.material.io/components/floating-action-button/guidelines) | Keep   | Preserve distinct sizes, color roles and shape changes. The large glyph is 36px. The screen owns edge placement.                                                                                                                              |
| fab                         | [extended-fab](https://m3.material.io/components/extended-fab/specs) · [Guide](https://m3.material.io/components/extended-fab/guidelines)                               | Keep   | The label and icon share a surface. The label contracts separately from its opacity. Expand and collapse timing comes from the component implementation.                                                                                      |
| fab-menu                    | [fab-menu](https://m3.material.io/components/fab-menu/specs) · [Guide](https://m3.material.io/components/fab-menu/guidelines)                                           | Review | The trigger becomes a 56px close control. Verify the top trailing origin for each alignment. The stagger is an implementation choice.                                                                                                         |
| chip                        | [chips](https://m3.material.io/components/chips/specs) · [Guide](https://m3.material.io/components/chips/guidelines)                                                    | Fixed  | Preserve 32px default height with a 48px target. Input chips reserve a separate remove target.                                                                                                                                                |
| badge                       | [badges](https://m3.material.io/components/badges/specs) · [Guide](https://m3.material.io/components/badges/guidelines)                                                 | Keep   | Dot and count variants use 6px and 16px heights. The general-purpose text badge is separate.                                                                                                                                                  |
| progress, circular-progress | [progress-indicators](https://m3.material.io/components/progress-indicators/specs) · [Guide](https://m3.material.io/components/progress-indicators/guidelines)          | Keep   | Linear and circular indicators distinguish determinate and indeterminate states. Preserve the gap and the linear stop indicator. Web animation playback is implementation-specific.                                                           |
| loading-indicator           | [loading-indicator](https://m3.material.io/components/loading-indicator/specs) · [Guide](https://m3.material.io/components/loading-indicator/guidelines)                | Keep   | The shape is 38px inside a 48px container. Use for an activity without a useful completion percentage.                                                                                                                                        |
| sonner                      | [snackbar](https://m3.material.io/components/snackbar/specs) · [Guide](https://m3.material.io/components/snackbar/guidelines)                                           | Adapt  | Sonner uses an inverse surface and polite live announcements. Its notification queue and stacking are product choices.                                                                                                                        |
| tooltip, hover-card         | [tooltips](https://m3.material.io/components/tooltips/specs) · [Guide](https://m3.material.io/components/tooltips/guidelines)                                           | Adapt  | Keep plain tooltip height and inverted roles. The hover card shares a popup primitive but has different content and focus requirements.                                                                                                       |
| card                        | [cards](https://m3.material.io/components/cards/specs) · [Guide](https://m3.material.io/components/cards/guidelines)                                                    | Keep   | Preserve the 12px container shape and the filled, elevated and outlined surface choices. Content padding can be customized.                                                                                                                   |
| dialog, alert-dialog        | [dialogs](https://m3.material.io/components/dialogs/specs) · [Guide](https://m3.material.io/components/dialogs/guidelines)                                              | Adapt  | Keep 28px corners and constrained width. The 80% exit scale is a web decision. Alert dialogs share the modal surface and require explicit decisions.                                                                                          |
| sheet, side-sheet           | [side-sheets](https://m3.material.io/components/side-sheets/specs) · [Guide](https://m3.material.io/components/side-sheets/guidelines)                                  | Adapt  | Use the side sheet reference for side placements. Check the panel width in its actual window. Top placement in the generic Sheet has no equivalent here.                                                                                      |
| drawer, sheet               | [bottom-sheets](https://m3.material.io/components/bottom-sheets/specs) · [Guide](https://m3.material.io/components/bottom-sheets/guidelines)                            | Review | Apply this reference to the bottom placement and Drawer. Keep drag feedback separate from scrim fade. Check the 640dp width limit in large windows.                                                                                           |
| separator                   | [divider](https://m3.material.io/components/divider/specs) · [Guide](https://m3.material.io/components/divider/guidelines)                                              | Keep   | Support inset or full-width horizontal separators through container spacing. Vertical separators are also used by web layouts.                                                                                                                |
| item                        | [lists](https://m3.material.io/components/lists/specs) · [Guide](https://m3.material.io/components/lists/guidelines)                                                    | Adapt  | Flat and segmented rows coexist. Segmentation, selection and media styling require the correct variant. Flat rows should not be presented as the sole expressive style.                                                                       |
| expressive-carousel         | [carousel](https://m3.material.io/components/carousel/specs) · [Guide](https://m3.material.io/components/carousel/guidelines)                                           | Adapt  | The multi-browse variant snaps to item boundaries. Verify small trailing item widths with actual viewport and media sizes. The general carousel has a different layout API.                                                                   |
| checkbox                    | [checkbox](https://m3.material.io/components/checkbox/specs) · [Guide](https://m3.material.io/components/checkbox/guidelines)                                           | Keep   | The visual box, state area and intended target measure 18, 40 and 48 units respectively. The 100ms check removal delay comes from Compose. Test enclosing label hit areas in context.                                                         |
| radio-group                 | [radio-button](https://m3.material.io/components/radio-button/specs) · [Guide](https://m3.material.io/components/radio-button/guidelines)                               | Keep   | The ring measures 20px and the state layer 40px. Give each row its own target area, 48px by default.                                                                                                                                          |
| switch                      | [switch](https://m3.material.io/components/switch/specs) · [Guide](https://m3.material.io/components/switch/guidelines)                                                 | Keep   | The track measures 52 by 32px. The handle changes size with selection, icons and press. Fast spatial and fast effects match the motion examples.                                                                                              |
| slider                      | [sliders](https://m3.material.io/components/sliders/specs) · [Guide](https://m3.material.io/components/sliders/guidelines)                                              | Adapt  | A 16px track and a 44px handle implement the compact size. Check live response and keyboard focus separately. All five documented track heights are not exposed.                                                                              |
| select, dropdown-menu       | [menus](https://m3.material.io/components/menus/specs) · [Guide](https://m3.material.io/components/menus/guidelines)                                                    | Review | Anchor the menu to its trigger. Segmented styling uses a 44px minimum item height. Check the 48px target recommendation separately. Baseline menu measurements do not define all expressive variants. Dense desktop menus may open instantly. |
| text-field                  | [text-fields](https://m3.material.io/components/text-fields/specs) · [Guide](https://m3.material.io/components/text-fields/guidelines)                                  | Adapt  | Baseline floating labels remain available. Prefer the expressive in-field label and joining corners for new designs. The catalog keeps the existing default.                                                                                  |
| navigation-bar              | [navigation-bar](https://m3.material.io/components/navigation-bar/specs) · [Guide](https://m3.material.io/components/navigation-bar/guidelines)                         | Keep   | Support the shorter flexible bar with horizontal items. Destination count and breakpoint changes belong to the host application.                                                                                                              |
| navigation-rail             | [navigation-rail](https://m3.material.io/components/navigation-rail/specs) · [Guide](https://m3.material.io/components/navigation-rail/guidelines)                      | Adapt  | Preserve collapsed and expanded presentations. Expansion and content fade are distinct. Verify modal versus standard placement at the window level.                                                                                           |
| app-bar                     | [app-bars](https://m3.material.io/components/app-bars/specs) · [Guide](https://m3.material.io/components/app-bars/guidelines)                                           | Review | The small bar is the default. Compare medium and large variants with the flexible app bars before assuming older layouts are interchangeable.                                                                                                 |
| toolbar                     | [toolbars](https://m3.material.io/components/toolbars/specs) · [Guide](https://m3.material.io/components/toolbars/guidelines)                                           | Keep   | The floating horizontal toolbar uses a 64px cross axis. Centering and safe placement depend on its container.                                                                                                                                 |
| tabs                        | [tabs](https://m3.material.io/components/tabs/specs) · [Guide](https://m3.material.io/components/tabs/guidelines)                                                       | Fixed  | Horizontal primary indicators follow the label width with 2px insets and a 24px minimum. Secondary indicators follow the tab. Hit testing includes the inset above and below the visible state layer.                                         |
| sidebar                     | [navigation-drawer](https://m3.material.io/components/navigation-drawer/specs) · [Guide](https://m3.material.io/components/navigation-drawer/guidelines)                | Adapt  | Sidebar is a web navigation shell, with local collapse, shortcuts and item density. It is not a direct implementation of every drawer dimension.                                                                                              |
| search                      | [search](https://m3.material.io/components/search/specs) · [Guide](https://m3.material.io/components/search/guidelines)                                                 | Review | Docked and expanded results are supported. Check margins and expansion on focus inside a full-width host rather than the isolated demo.                                                                                                       |
| calendar, date-picker       | [date-pickers](https://m3.material.io/components/date-pickers/specs) · [Guide](https://m3.material.io/components/date-pickers/guidelines)                               | Keep   | Calendar and date picker share the date grid. Docked and modal presentations coexist. Choose by available space and input mode.                                                                                                               |
| scroll-field                | [scroll-fields](https://m3.material.io/components/scroll-fields/specs) · [Guide](https://m3.material.io/components/scroll-fields/guidelines)                            | Adapt  | A spinbutton and editable value provide alternatives to wheel input. Verify focus and keyboard interaction independently from scrolling.                                                                                                      |
| time-picker                 | [time-pickers](https://m3.material.io/components/time-pickers/specs) · [Guide](https://m3.material.io/components/time-pickers/guidelines)                               | Adapt  | Input and dial modes use distinct field sizes and period controls. Scroll mode uses the scroll field primitive.                                                                                                                               |

## Remaining 40 entries

These are shared foundations, helpers or related web patterns. Each inherits
the appropriate roles and interaction conventions from its own primitives.
No direct Android interaction contract is assumed for the entire group.

| Entries                                                                        | Review basis                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ripple, icon, shape, theme-provider                                            | Use [states](https://m3.material.io/foundations/interaction/states/applying-states), [icons](https://m3.material.io/styles/icons/overview), [shape](https://m3.material.io/styles/shape/overview) and [motion](https://m3.material.io/styles/motion/overview/specs). Keep color seeds and scheme overrides. |
| spinner, skeleton, alert, toast                                                | Keep visual status, live announcements and reduced motion separate from the Material loading indicator and snackbar timing.                                                                                                                                                                                 |
| popover, accordion, collapsible, scroll-area, resizable                        | Review focus return, dismissal and measured layout. Popup motion follows a related primitive. Native scrolling and resize gestures stay local.                                                                                                                                                              |
| avatar, carousel, table, chart, kbd, aspect-ratio, empty                       | Preserve content hierarchy, clipping, data readability and keyboard access. The generic carousel is independent of the expressive carousel.                                                                                                                                                                 |
| message, bubble, marker, attachment, message-scroller, questionnaire           | Check chat composition, text and media roles, scroll anchoring and the selection controls inside questions. There is no exact chat timing contract in these pages.                                                                                                                                          |
| native-select, combobox, input, textarea, input-group, input-otp, field, label | Keep browser interaction, validation and label association. Combobox inherits the menu primitive. The compact fields are independent of the expressive text field.                                                                                                                                          |
| breadcrumb, pagination, navigation-menu, command, context-menu, menubar        | Check link and current-state semantics, focus traversal and dismissal. Context menus and menu bars inherit menu motion without prescribing a desktop opening delay.                                                                                                                                         |

## Verification limits

Both sample inputs and rendered controls matter. Compare a 30ms press followed
by another press, keyboard focus loss, pointer cancellation and the independent
ripple fade. Check the computed curve and duration on a switch and in a menu
portal after mounting. Render each catalog entry in both views. These
checks do not certify all target sizes, assistive technologies, gesture paths,
breakpoints or theme combinations.
