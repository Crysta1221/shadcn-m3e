import type { PNode, PValue } from "./node";

/** the languages the editor speaks; kept in step with `Lang` in lib/i18n without importing it */
export type PartLang = "ja" | "en" | "zh" | "ko";

/** a label or a seed text in the editor's languages: `en` is the canonical `label`/`default` */
export type Labels = Partial<Record<PartLang, string>>;

/** a choice of an `enum` prop: the value the component takes, and what the panel calls it */
export type Choice = string | { value: string; label: string; labels?: Labels };

/** one row of a `list` prop: a tab, a menu entry, a destination */
export type ListItem = { label: string; icon?: string; variant?: string; width?: string };

/** a per-row choice of a `list` prop: one more column beside the icon and the words
 *  (a button group's per-row variant, say) */
export type ListField = { key: "variant" | "width"; label: string; options: Choice[] };

/** One editable prop of a part. The panel builds its controls from these, and `tree` reads the values back. */
export type PropDef = {
  key: string;
  label: string;
  /** what the panel calls the prop in each language; `label` stays the English one */
  labels?: Labels;
  /** the prop only exists when this holds for the current values (a basic dialog's icon, a full-screen one's size) */
  when?: (p: P) => boolean;
} & (
  | { kind: "text"; default: string; multiline?: boolean; /** the seed in each language; `default` stays English */ defaults?: Labels }
  | { kind: "enum"; default: string; options: Choice[] }
  | { kind: "bool"; default: boolean }
  | {
      kind: "number";
      default: number;
      min: number;
      max: number;
      step?: number;
      unit?: string;
      /** the measure the canvas handles pull when it is not the prop's name (a basic
       *  dialog's `dialogWidth` is still a width) */
      axis?: "width" | "height";
    }
  /** a Material Symbols name; "" means no icon */
  | { kind: "icon"; default: string }
  /** an image the author picks or links: a `data:` URL or an http(s) address; "" is none */
  | { kind: "image"; default?: string }
  /** rows the author adds and removes; `icons` gives each row an icon as well,
   *  `fields` one more choice per row */
  | { kind: "list"; default: ListItem[]; min?: number; max?: number; icons?: boolean; fields?: ListField[] }
);

/** the prop values of one part, read by key with the part's own defaults filled in */
export type P = {
  s: (key: string) => string;
  n: (key: string) => number;
  b: (key: string) => boolean;
  list: (key: string) => ListItem[];
};

/** the screen a part is drawn on, when it is on one: the frame's size. Anything a part draws
 *  that would fill or be bounded by a real screen is bounded by this instead. */
export type Screen = { w: number; h: number };

/** a place inside a part a tap can be sent from: a destination, a menu item, an icon at a bar's
 *  end. `key` is what the item's `actions` map stores under ("tab:2", "icon"); the nodes that
 *  answer to it carry `data-tap` so the preview can tell the places of one part apart. */
export type PartSlot = { key: string; label: string; icon?: string };

/** the part's place on a screen: a bar pinned to an edge, a corner FAB, a centered overlay.
 *  Tidy pins it and the prompt describes it by this, the same role a legacy kind plays. */
export type PartRole = "top" | "bottom" | "floatingBottom" | "fab" | "overlay" | "rail" | "label" | "control" | "listLike" | "fullWidth";

export type PartDef = {
  /** the docs page of the component: /components/<slug> */
  slug: string;
  /** the name the docs and the palette give it */
  name: string;
  /** the name in each language; `name` stays the docs' English one */
  labels?: Labels;
  /** one of the docs' categories */
  category: string;
  /** Material Symbols name, for the palette tile */
  icon: string;
  /** the role it plays on a screen, fixed or read off the props; none flows with the body rows */
  role?: PartRole | ((p: P) => PartRole | undefined);
  /** the size it takes on the canvas until it has been measured */
  w: number;
  h: number;
  props: PropDef[];
  /** the part can take a fill role, a text role and custom corners: the panel offers them, and
   *  they are painted onto the node(s) named by `target` (the tree's root when left out).
   *  `radius` is the corner radius the component already has, the seed the corner editor starts from. */
  appearance?: { target?: string | string[]; radius?: number };
  /** the places inside the part a tap can be sent from, for the panel's slot strip and the
   *  preview's `data-tap` delegation */
  slots?: (p: P) => PartSlot[];
  /** the prop that remembers which entry is chosen; a tap moves it in the preview, and the
   *  destination bars that share their entries share the choice across screens too */
  selectKey?: string;
  /** the JSX the part stands for */
  tree: (p: P) => PNode;
  /** what the canvas draws instead of `tree`, for a part whose open look is not `tree` made to start open */
  view?: (p: P, screen?: Screen) => PNode;
  /** A part that opens something (a dialog, a menu, a popover) is drawn open on the canvas, inside
   *  a box of this size, so it looks the way it does in use. The code it prints is `tree`, closed. */
  open?: {
    /** A live trigger for actions whose printed event handler cannot run in the editor. */
    live?: (p: P) => PNode;
    box: (p: P) => { w: number; h: number; ax?: "start" | "end" | "center"; ay?: "start" | "end" | "center" };
    /** the trigger is drawn too (a menu hangs off its button) unless this is "hide" (a dialog stands alone) */
    trigger?: "show" | "hide";
    /** the box hugs the overlay drawn inside it: it is measured and the part stands where the overlay is,
     *  instead of the overlay floating inside a larger box. For parts whose trigger is hidden. */
    fit?: boolean;
    /** props for the overlay's root while it is drawn open, over `open: true` and `modal: false` */
    root?: Record<string, PValue>;
    /** the component to draw in place of another while the part is open (a context menu opens at the pointer, which a drawing has none of) */
    rename?: (type: string) => string;
  };
};

export type PropValues = Record<string, unknown>;

/** the box a popup that opens to one side of its trigger is drawn in, with the trigger placed so the popup has room */
export function around(side: string, popupW: number, popupH: number, triggerW: number, triggerH: number, gap = 8) {
  const across = side === "left" || side === "right";
  const w = across ? triggerW + gap + popupW : Math.max(triggerW, popupW);
  const h = across ? Math.max(triggerH, popupH) : triggerH + gap + popupH;
  /* the trigger sits where the popup has room: popups open centered on it, so across a vertical gap it is centered, and it hugs the side the popup is not on */
  return { w, h, ax: across ? (side === "left" ? ("end" as const) : ("start" as const)) : ("center" as const), ay: across ? ("center" as const) : side === "top" ? ("end" as const) : ("start" as const) };
}
