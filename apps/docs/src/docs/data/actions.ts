import type { DocEntry } from "../registry"

export const actions: DocEntry[] = [
  {
    slug: "button",
    name: "Button",
    category: "Actions",
    icon: "touch_app",
    origin: "shadcn",
    description:
      "Buttons let people take action. Five styles, five sizes, and two shapes — pressing one morphs its corners and lights it with a ripple.",
    spec: "https://m3.material.io/components/buttons/overview",
    imports: [{ from: "button", names: ["Button"] }],
    notes: [
      "Use it exactly like the shadcn/ui Button. The shadcn variant names (default, secondary, outline, ghost, destructive, link) map onto the M3 styles.",
      "Filled is the highest emphasis, then tonal, elevated, outlined and text.",
      "On a quick tap, the corners reach at least 75% of their pressed shape before returning. This also works with disableRipple.",
      "Icon-only buttons use the icon-* sizes. They also come in narrow and wide widths.",
      "To make a link that looks like a button pass a link to render and set nativeButton={false}.",
    ],
    props: [
      {
        rows: [
          {
            name: "variant",
            type: '"filled" | "tonal" | "elevated" | "outlined" | "text" | "default" | "secondary" | "tertiary" | "outline" | "ghost" | "destructive" | "link"',
            default: '"default"',
            description:
              "default is the same as filled, secondary the same as tonal, outline the same as outlined and ghost the same as text.",
          },
          {
            name: "size",
            type: '"xs" | "sm" | "default" | "md" | "lg" | "xl" | "icon-xs" | "icon-sm" | "icon" | "icon-md" | "icon-lg" | "icon-xl"',
            default: '"default"',
            description:
              "Heights are 32, 40, 40, 56, 96 and 136dp. The icon sizes are square.",
          },
          {
            name: "shape",
            type: '"round" | "square"',
            default: '"round"',
            description:
              "Round buttons are fully rounded; square ones use the size's square corner. Pressing morphs either into a smaller corner.",
          },
          {
            name: "width",
            type: '"default" | "narrow" | "wide"',
            default: '"default"',
            description: "Width of icon-only buttons.",
          },
          {
            name: "disableRipple",
            type: "boolean",
            default: "false",
            description: "Turn the press ripple off.",
          },
        ],
      },
    ],
  },
  {
    slug: "toggle",
    name: "Toggle",
    category: "Actions",
    icon: "toggle_on",
    origin: "shadcn",
    description:
      "A two-state button. Selecting it swaps its shape (round ↔ square) and its container color.",
    spec: "https://m3.material.io/components/buttons/overview",
    imports: [{ from: "toggle", names: ["Toggle"] }],
    notes: [
      "Selection changes on activation. On a quick tap, the corners travel at least 75% toward the pressed shape before settling into the new selection.",
      'The standard variant has no container until selected; icons of selected toggles are filled when you use `<Icon fill="auto" />`.',
    ],
    props: [
      {
        rows: [
          {
            name: "variant",
            type: '"default" | "filled" | "tonal" | "outline" | "elevated"',
            default: '"default"',
            description: "Container style when not selected.",
          },
          {
            name: "size",
            type: '"xs" | "sm" | "default" | "md" | "lg"',
            default: '"default"',
            description: "Same sizes as Button.",
          },
          {
            name: "shape",
            type: '"round" | "square"',
            default: '"round"',
            description:
              "The resting shape. A selected toggle takes the other one.",
          },
        ],
      },
    ],
  },
  {
    slug: "toggle-group",
    name: "Toggle group",
    category: "Actions",
    icon: "view_column",
    origin: "shadcn",
    description:
      "A row of toggles that acts as one choice (or many). Standard groups keep their own shapes; connected groups fuse into a single pill.",
    spec: "https://m3.material.io/components/button-groups/overview",
    imports: [
      { from: "toggle-group", names: ["ToggleGroup", "ToggleGroupItem"] },
    ],
    notes: [
      "In a standard horizontal group, a pressed toggle grows by up to 15% as its neighbours make room. A quick tap lets both width and corners reach at least 75% of their travel.",
      "spacing={0} is a connected group: 2dp gaps, size-specific corners, and the selected item turns fully round.",
    ],
    props: [
      {
        rows: [
          {
            name: "spacing",
            type: "number",
            default: "By size",
            description: "Gap in Tailwind spacing units; 0 connects the group.",
          },
          {
            name: "orientation",
            type: '"horizontal" | "vertical"',
            default: '"horizontal"',
            description: "Layout direction.",
          },
          {
            name: "variant / size / shape",
            type: "same as Toggle",
            description: "Applied to every item.",
          },
        ],
      },
    ],
  },
  {
    slug: "button-group",
    name: "Button group",
    category: "Actions",
    icon: "splitscreen",
    origin: "shadcn",
    description:
      "Lays out related buttons. Connected groups fuse them; standard groups keep them apart and let the pressed one grow.",
    spec: "https://m3.material.io/components/button-groups/overview",
    imports: [
      {
        from: "button-group",
        names: ["ButtonGroup", "ButtonGroupSeparator", "ButtonGroupText"],
      },
    ],
    notes: [
      "In a standard horizontal group, a pressed button grows by up to 15% as its neighbours make room. A quick tap lets both width and corners reach at least 75% of their travel.",
    ],
    props: [
      {
        rows: [
          {
            name: "variant",
            type: '"connected" | "standard"',
            default: '"connected"',
            description:
              "Connected groups use 2dp gaps and follow the first button’s shape. Standard groups use size-specific gaps and expand the pressed button.",
          },
          {
            name: "orientation",
            type: '"horizontal" | "vertical"',
            default: '"horizontal"',
            description: "Layout direction.",
          },
        ],
      },
    ],
  },
  {
    slug: "split-button",
    name: "Split button",
    category: "Actions",
    icon: "arrow_drop_down_circle",
    origin: "m3e",
    description:
      "One action plus a menu of related ones. The trailing button turns into a circle and its arrow flips while the menu is open.",
    spec: "https://m3.material.io/components/split-button/overview",
    imports: [{ from: "split-button", names: ["SplitButton"] }],
    notes: [
      "Wrap it in a DropdownMenu and pass the menu trigger through renderTrailing to open a menu from the arrow.",
    ],
    props: [
      {
        rows: [
          {
            name: "variant",
            type: "Button variant",
            default: '"default"',
            description: "Style of both segments.",
          },
          {
            name: "size",
            type: '"xs" | "sm" | "md" | "lg" | "xl"',
            default: '"sm"',
            description: "Segment height: 32, 40, 56, 96 or 136dp.",
          },
          {
            name: "open",
            type: "boolean",
            description:
              "Whether the menu is open; drives the trailing shape and arrow.",
          },
          {
            name: "onAction",
            type: "() => void",
            description: "Click handler for the leading segment.",
          },
          {
            name: "renderTrailing",
            type: "(button: ReactElement) => ReactElement",
            description: "Wrap the trailing button, e.g. in a menu trigger.",
          },
        ],
      },
    ],
  },
  {
    slug: "fab",
    name: "FAB",
    category: "Actions",
    icon: "add_circle",
    origin: "m3e",
    description:
      "The floating action button for a screen's primary action, and its extended form with a label.",
    spec: "https://m3.material.io/components/floating-action-button/overview",
    imports: [{ from: "fab", names: ["Fab", "ExtendedFab"] }],
    props: [
      {
        title: "Fab",
        rows: [
          {
            name: "size",
            type: '"sm" | "default" | "md" | "lg"',
            default: '"default"',
            description: "40, 56, 80 or 96dp with 12, 16, 20 and 28dp corners.",
          },
          {
            name: "color",
            type: '"primary-container" | "secondary-container" | "tertiary-container" | "primary" | "secondary" | "tertiary" | "surface"',
            default: '"primary-container"',
            description: "Container color.",
          },
          {
            name: "lowered",
            type: "boolean",
            default: "false",
            description: "Use elevation 1 instead of 3.",
          },
        ],
      },
      {
        title: "ExtendedFab",
        rows: [
          {
            name: "icon",
            type: "ReactNode",
            description: "Leading icon; the label is the children.",
          },
          {
            name: "collapsed",
            type: "boolean",
            default: "false",
            description:
              "Collapse to an icon-only FAB (for example while scrolling).",
          },
        ],
      },
    ],
  },
  {
    slug: "fab-menu",
    name: "FAB menu",
    category: "Actions",
    icon: "menu_open",
    origin: "m3e",
    description:
      "A FAB that opens into a stack of related actions. The FAB becomes a close button, and the items spring in nearest-first.",
    spec: "https://m3.material.io/components/fab-menu/overview",
    imports: [
      {
        from: "fab-menu",
        names: ["FabMenu", "FabMenuTrigger", "FabMenuContent", "FabMenuItem"],
      },
    ],
    notes: [
      'Place the menu where a FAB would go (bottom right). Use align="start" on FabMenuContent when it sits on the left.',
      "Escape and clicks outside close it. Up to six items is recommended.",
    ],
  },
  {
    slug: "chip",
    name: "Chip",
    category: "Actions",
    icon: "label",
    origin: "m3e",
    description:
      "Filter chips round out when selected. Input chips can represent people or removable values.",
    spec: "https://m3.material.io/components/chips/overview",
    imports: [{ from: "chip", names: ["Chip", "FilterChip", "InputChip"] }],
    notes: [
      "Give InputChip both onClick and onRemove for two separate buttons. Tab moves from the main action to the remove button. Removing the chip never triggers the main action.",
      "Chips follow the surrounding text direction. In RTL, the leading icon moves to the right and the remove action and its touch target move to the left.",
      "Use removeLabel to name the value being removed. Delete and Backspace work while the remove button has focus.",
    ],
    props: [
      {
        rows: [
          {
            name: "variant",
            type: '"flat" | "elevated"',
            default: '"flat"',
            description: "Outlined (flat) or elevated container.",
          },
          {
            name: "icon",
            type: "string | ReactNode",
            description: "Leading icon: a Material Symbols name or a node.",
          },
          {
            name: "size",
            type: '"default" | "md" | "lg"',
            default: '"default"',
            description:
              "Height: 32dp, 40dp or 56dp; padding and icon size follow it.",
          },
        ],
      },
      {
        title: "InputChip",
        rows: [
          {
            name: "person / selected",
            type: "boolean",
            description:
              "People chips stay round. Selected chips use the secondary container.",
          },
          {
            name: "onClick",
            type: "MouseEventHandler<HTMLSpanElement>",
            description:
              "Turns the chip label into a button. Use aria-label to name its action.",
          },
          {
            name: "onRemove",
            type: "() => void",
            description:
              "Shows a remove button. Update your state in this callback to remove the chip.",
          },
          {
            name: "removeLabel",
            type: "string",
            default: '"Remove"',
            description: "Accessible name of the remove button.",
          },
        ],
      },
    ],
  },
  {
    slug: "ripple",
    name: "Ripple",
    category: "Actions",
    icon: "touch_app",
    origin: "m3e",
    description: "Press feedback for custom interactive surfaces.",
    imports: [{ from: "ripple", names: ["Ripple"] }],
    notes: [
      "Place Ripple directly inside a button or link. Apply state-layer and focus-ring to the control. The ripple follows its corners and uses currentColor unless you set --ripple-color.",
      "Style the control with data-press while the pointer or activation key is down. Release clears it immediately. The ripple starts fading once it has been visible for at least 225ms and the press has ended, even with reduced motion.",
      "When controls with Ripple are nested, the innermost control owns the feedback even if its animation is disabled. Click handlers still receive bubbling events.",
    ],
    props: [
      {
        title: "Ripple",
        rows: [
          {
            name: "disabled",
            type: "boolean",
            default: "false",
            description:
              "Hides the ripple animation. The control still tracks presses and accepts input.",
          },
          {
            name: "className",
            type: "string",
            description: "Classes applied to the span that clips the ripple.",
          },
        ],
      },
    ],
  },
]
