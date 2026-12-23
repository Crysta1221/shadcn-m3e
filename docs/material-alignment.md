# Material 3 Expressive alignment

See the [design documentation review](material-design-review.md) for Web motion, press behavior and outstanding differences.

This pass uses [Google AndroidX Material 3 at f5f4fda](https://github.com/androidx/androidx/tree/f5f4fda162ec0d51254768ffeea80d3eeaa3fde5/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3) and
[its token definitions](https://github.com/androidx/androidx/tree/f5f4fda162ec0d51254768ffeea80d3eeaa3fde5/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens). A reference such as `ButtonSmall`
means `tokens/ButtonSmallTokens.kt`. A filename refers to the implementation.
The table records the defaults reviewed in the fork based on `825afd9`.
Some rows inherit a change through a primitive or shared CSS utility.

43 entries have a relevant Compose component, token set or related primitive.
The other 39 were reviewed as web components using shared roles and
interaction conventions. They do not have a one-to-one token mapping in
this review. Web layout, Base UI focus and gesture
handling, compact variants and application content remain platform-specific.

A CSS pixel represents one dp at the default scale. CSS motion roles use the
[Web conversion table](https://m3.material.io/styles/motion/overview/specs). Interrupted CSS transitions do not carry
velocity like the native integrator. Expressive is the baseline. Standard
motion, reduced motion, theme seeds and shape overrides remain available.

## Coverage

The live gallery loads the examples by component, including the standalone
sidebar layout and separate demos for Ripple and the Base UI Toast provider.
The registry groups navigation bar and rail under `navigation` and exposes
the theme provider under `theme`. The other registry items (`all`, `base`,
`cn`, `portal-container`, `shapes`, `styles`, `use-image-theme`, `use-mobile`
and `use-standard-group`) are bundles or shared infrastructure. Their visual
effects are reviewed through the components that use them.

| Entry                 | AndroidX reference or Web                                          | Scope and decision                                                                                        |
| --------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `button`              | ButtonXSmall, ButtonSmall, IconButtonSmall                         | Use XS insets and gaps. Keep DefaultEffects for the corner transition.                                    |
| `toggle`              | ButtonXSmall, ButtonLarge                                          | Match size-dependent label gaps, square corners and large outline.                                        |
| `toggle-group`        | ConnectedButtonGroupSmall                                          | Use shared toggle sizing. Keep the group selection model.                                                 |
| `button-group`        | ConnectedButtonGroupSmall, StandardButtonGroupSmall                | Keep connected and standard spacing and the press expansion helper.                                       |
| `split-button`        | SplitButtonXSmall, SplitButtonSmall, SplitButtonMedium             | Include icon in trailing width. Grow inner corners on hover and press.                                    |
| `fab`                 | FabLarge, ExtendedFabLarge                                         | Set large icon size and extended spacing. Separate label fade from expansion.                             |
| `fab-menu`            | FabMenuBaseline                                                    | Use separate geometry and opacity transitions for the trigger and items.                                  |
| `chip`                | Chips, FilterChip                                                  | Apply selected and pressed shapes, leading gap and FastSpatial.                                           |
| `ripple`              | Ripple.kt                                                          | Separate press lifetime from ripple playback. Respect reduced motion.                                     |
| `badge`               | Badge                                                              | Keep the 6 and 16 unit notification variants. Generic labels remain a web extension.                      |
| `progress`            | LinearProgressIndicator                                            | Keep active, track and stop roles and the existing wavy variant.                                          |
| `circular-progress`   | CircularProgressIndicator                                          | Keep ring sizing, gaps and the determinate progress model.                                                |
| `loading-indicator`   | LoadingIndicator                                                   | Keep the 38 unit morph inside a 48 unit container.                                                        |
| `spinner`             | Web                                                                | Retain the lightweight spinning glyph and inherited foreground.                                           |
| `skeleton`            | Web                                                                | Retain the placeholder surface and reduced motion behavior.                                               |
| `sonner`              | Snackbar                                                           | Use inverse roles. Retain the Sonner stack and gesture handling.                                          |
| `toast`               | Web                                                                | Separate swipe transforms and fading. Exercise the Base UI provider separately.                           |
| `tooltip`             | PlainTooltip, Tooltip.kt                                           | Set minimum width and split popup scale and opacity.                                                      |
| `alert`               | Web                                                                | Keep inline status text and semantic color pairs.                                                         |
| `card`                | FilledCard, ElevatedCard, OutlinedCard                             | Keep surface roles, corners and elevation variants.                                                       |
| `dialog`              | Dialog, Scrim                                                      | Separate dialog geometry and alpha. Use effects for scrim opacity.                                        |
| `alert-dialog`        | AlertDialog.kt, Dialog                                             | Share dialog motion. Retain modal focus and explicit actions.                                             |
| `sheet`               | SheetBottom, Scrim                                                 | Split slide and scrim timing. Side placements remain web extensions.                                      |
| `side-sheet`          | Web                                                                | Keep standard and modal width behavior and inherited sheet transitions.                                   |
| `drawer`              | SheetBottom                                                        | Keep drag handle and sheet roles. Delegate swipe progress to Base UI.                                     |
| `popover`             | Web                                                                | Use shared popup scale and opacity with anchored positioning.                                             |
| `hover-card`          | Web                                                                | Use shared popup motion. Preserve hover intent delays.                                                    |
| `accordion`           | Web                                                                | Keep measured content height transitions and keyboard disclosure.                                         |
| `collapsible`         | Web                                                                | Keep measured height and reduced motion handling.                                                         |
| `separator`           | Divider                                                            | Keep divider thickness and outline role.                                                                  |
| `scroll-area`         | Web                                                                | Keep native scrolling and themed thumb.                                                                   |
| `resizable`           | Web                                                                | Keep the keyboard separator and focus state.                                                              |
| `item`                | List, ListItem.kt                                                  | Use flat default rows, one and two line heights and variant-specific media corners.                       |
| `icon`                | Web                                                                | Keep Material Symbols, explicit sizes and fill handling. The host component owns sizing.                  |
| `avatar`              | Web                                                                | Keep image clipping and fallback contrast roles.                                                          |
| `carousel`            | Web                                                                | Keep web scrolling, clipping and previous and next controls.                                              |
| `expressive-carousel` | Web                                                                | Keep adaptive item widths and shape masking. No exact token match in this snapshot.                       |
| `table`               | Web                                                                | Retain tabular layout, row states and dividers.                                                           |
| `chart`               | Web                                                                | Preserve data-specific series palettes and themed tooltip surface.                                        |
| `kbd`                 | Web                                                                | Retain compact key label type and contrast.                                                               |
| `aspect-ratio`        | Web                                                                | Keep layout behavior independent of theme.                                                                |
| `empty`               | Web                                                                | Keep headline and supporting text hierarchy.                                                              |
| `shape`               | Shape                                                              | Use shared shape scale. Retain the web shape paths.                                                       |
| `message`             | Web                                                                | Keep conversational grouping and text roles.                                                              |
| `bubble`              | Web                                                                | Keep sender-dependent corners and container roles.                                                        |
| `marker`              | Web                                                                | Keep inline type and secondary emphasis.                                                                  |
| `attachment`          | Web                                                                | Keep media preview clipping and action states.                                                            |
| `message-scroller`    | Web                                                                | Separate jump control scale and alpha. Preserve scroll anchoring.                                         |
| `questionnaire`       | Web                                                                | Inherit selection controls and action states.                                                             |
| `checkbox`            | Checkbox, Checkbox.kt                                              | Draw with DefaultSpatial. Separate check and clear color timing and delay the clear.                      |
| `radio-group`         | RadioButton, RadioButton.kt                                        | Use DefaultEffects for the ring and FastSpatial for the indicator.                                        |
| `switch`              | Switch, Switch.kt                                                  | Synchronize thumb geometry with FastSpatial. Keep color on FastEffects and correct focus and press roles. |
| `slider`              | Slider, Slider.kt                                                  | Narrow the handle on keyboard focus. Use track-relative stop inset and color.                             |
| `select`              | SegmentedMenu                                                      | Share menu motion, selected roles and item shape with dropdowns.                                          |
| `native-select`       | Web                                                                | Keep browser-owned popup. Theme the closed field.                                                         |
| `combobox`            | OutlinedAutocomplete, SegmentedMenu                                | Inherit menu transitions and text input roles. Preserve filtering.                                        |
| `text-field`          | FilledTextField, OutlinedTextField                                 | Animate label position and size separately from color. Coordinate notch and affixes.                      |
| `input`               | Web                                                                | Keep the compact web field and shared outline, error and focus roles.                                     |
| `textarea`            | Web                                                                | Retain multiline resizing and shared field roles.                                                         |
| `input-group`         | Web                                                                | Keep add-on positioning and focus propagation.                                                            |
| `input-otp`           | Web                                                                | Retain slot dimensions and keyboard entry semantics.                                                      |
| `field`               | Web                                                                | Preserve the shared label, description and error hierarchy.                                               |
| `label`               | Web                                                                | Preserve linked controls and disabled state.                                                              |
| `navigation-bar`      | NavigationBar, NavigationBarHorizontalItem                         | Update selected label role and horizontal gap. Separate indicator movement and color.                     |
| `navigation-rail`     | NavigationRailColor, NavigationRailCollapsed                       | Adjust selected labels and transitions. Preserve narrow and default widths.                               |
| `app-bar`             | AppBarSmall, AppBar                                                | Keep small height and scrolled surface and elevation.                                                     |
| `toolbar`             | FloatingToolbar                                                    | Keep horizontal height, vertical width and floating container shape.                                      |
| `tabs`                | PrimaryNavigationTab, TabRow.kt                                    | Set default icon size. Keep DefaultSpatial on the indicator.                                              |
| `breadcrumb`          | Web                                                                | Keep link hierarchy and muted separators.                                                                 |
| `pagination`          | Web                                                                | Inherit button states and current-page styling.                                                           |
| `navigation-menu`     | Web                                                                | Split popup motion while preserving pointer entry and exit behavior.                                      |
| `sidebar`             | Web                                                                | Separate item geometry and effects. Keep the responsive drawer and full-page example.                     |
| `search`              | SearchBar, SearchView                                              | Keep standard bar height and align expansion and content effects.                                         |
| `command`             | Web                                                                | Use dialog and list roles. Preserve filtering and keyboard navigation.                                    |
| `dropdown-menu`       | SegmentedMenu, Menu.kt                                             | Use shared menu scale and fade. Retain segmented corners and insets.                                      |
| `context-menu`        | SegmentedMenu, Menu.kt                                             | Inherit menu timing and retain context positioning.                                                       |
| `menubar`             | SegmentedMenu, Menu.kt                                             | Inherit menu timing and retain desktop traversal.                                                         |
| `calendar`            | DatePickerModal                                                    | Retain 40 unit date cells and range treatment.                                                            |
| `date-picker`         | DatePickerModal, DateInputModal                                    | Keep 360 unit modal width and 72 by 36 year cells. Inherit dialog motion.                                 |
| `scroll-field`        | Web                                                                | Keep wheel scrolling and field type roles.                                                                |
| `time-picker`         | TimePicker, TimeInput                                              | Adjust field corners, period roles and type. Separate dial movement from face effects.                    |
| `theme-provider`      | ColorLight, ColorDark, TypeScale, ExpressiveMotion, StandardMotion | Correct five letter spacings. Preserve seed colors, both motion schemes and downstream overrides.         |

## Verification scope

- Open every example in a desktop light layout and a narrow dark layout.
  Check mounting, overflow, browser errors and missing examples separately.
- Inspect computed styles after transitions settle. In particular, check
  the actual SVG width inside split buttons because button styles can
  override the SVG width attribute.
- Verify a short pointer tap and Space release on Ripple, a menu open and
  Escape dismissal, a Toast notification and a keyboard switch toggle.
- The initial Compose audit (before switching to Web motion) covered 96 color roles across light and dark mode,
  120 typography fields, eight corners, four state layers, 24 spring
  parameters, 104 dimensions, 11 motion bindings and one state color.
  It does not exercise every combination of size, theme and input state.
