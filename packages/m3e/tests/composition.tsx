import { BarChart } from "recharts"
import { AppBar } from "@/components/m3e/app-bar"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
} from "@/components/m3e/carousel"
import { ChartContainer, ChartTooltipContent } from "@/components/m3e/chart"
import { Icon } from "@/components/m3e/icon"
import {
  MessageScrollerProvider,
  MessageScroller,
  MessageScrollerViewport,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerButton,
  useMessageScroller,
} from "@/components/m3e/message-scroller"
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuContent,
  NavigationMenuLink,
} from "@/components/m3e/navigation-menu"
import { PaginationLink } from "@/components/m3e/pagination"
import { SplitButton } from "@/components/m3e/split-button"
import { PortalContainer } from "@/components/m3e/portal-container"
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from "@/components/m3e/sheet"
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerFooter,
} from "@/components/m3e/drawer"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
} from "@/components/m3e/dropdown-menu"
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuCheckboxItem,
  ContextMenuSub,
  ContextMenuSubTrigger,
} from "@/components/m3e/context-menu"
import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarCheckboxItem,
  MenubarSub,
  MenubarSubTrigger,
} from "@/components/m3e/menubar"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "@/components/m3e/select"
import { Fab } from "@/components/m3e/fab"
import { Checkbox } from "@/components/m3e/checkbox"
import { Switch } from "@/components/m3e/switch"
import { ButtonGroup } from "@/components/m3e/button-group"
import { AspectRatio } from "@/components/m3e/aspect-ratio"
import { Button } from "@/components/m3e/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/m3e/toggle-group"
import { Label } from "@/components/m3e/label"
import { RadioGroup, RadioGroupItem } from "@/components/m3e/radio-group"
import { Activity, StrictMode, useLayoutEffect, useState, useRef } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"
import { Field } from "@base-ui/react/field"
import { Calendar } from "@/components/m3e/calendar"
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
} from "@/components/m3e/combobox"
import {
  ColorModeProvider,
  useColorMode,
} from "@/components/m3e/color-mode-provider"
import { M3eProvider } from "@/components/m3e/m3e-provider"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/m3e/dialog"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/m3e/alert-dialog"
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/m3e/popover"
import {
  HoverCard,
  HoverCardTrigger,
  HoverCardContent,
} from "@/components/m3e/hover-card"
import { ExpressiveCarousel } from "@/components/m3e/expressive-carousel"
import {
  FabMenu,
  FabMenuTrigger,
  FabMenuContent,
  FabMenuItem,
} from "@/components/m3e/fab-menu"
import { SearchView, SearchResult } from "@/components/m3e/search"
import {
  Sidebar,
  SidebarProvider,
  SidebarRail,
  SidebarMenuButton,
  SidebarTrigger,
} from "@/components/m3e/sidebar"
import {
  Toaster as SnackbarHost,
  toast as snackbar,
} from "@/components/m3e/sonner"
import { TimePicker, type TimeValue } from "@/components/m3e/time-picker"
import { Toaster, toast } from "@/components/m3e/toast"
import {
  M3ThemeProvider,
  useM3Theme,
  useThemeContext,
} from "@/components/m3e/m3-theme-provider"
import { useImageTheme } from "@/components/m3e/use-image-theme"
import { DatePicker, DatePickerModal } from "@/components/m3e/date-picker"
import { NavigationBar, NavigationBarItem } from "@/components/m3e/navigation"
import { Card } from "@/components/m3e/card"
import { Chip, FilterChip, InputChip } from "@/components/m3e/chip"
import { Toggle } from "@/components/m3e/toggle"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/m3e/tooltip"
import {
  Item,
  ItemGroup,
  ItemTitle,
  ItemDescription,
  ItemMedia,
} from "@/components/m3e/item"
import { DockedToolbar, FloatingToolbar } from "@/components/m3e/toolbar"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/m3e/tabs"

function ThemeActions({ leave }: { leave: () => void }) {
  const { theme, setSeedColor, resetTheme } = useM3Theme()
  const originalReset = useRef(resetTheme)
  return (
    <>
      <output>{theme.source.primary}</output>
      <button
        onClick={() => {
          setSeedColor("#112233")
          leave()
        }}
      >
        Save and switch
      </button>
      <button
        onClick={() => {
          resetTheme()
          leave()
        }}
      >
        Reset and switch
      </button>
      <button onClick={() => originalReset.current()}>Old reset</button>
    </>
  )
}

export function Accounts() {
  const [key, setKey] = useState("A")
  return (
    <M3ThemeProvider storageKey={key}>
      <ThemeActions leave={() => setKey("B")} />
    </M3ThemeProvider>
  )
}

function ResetBeforeSave({ leave }: { leave: () => void }) {
  const { theme, resetTheme, setSeedColor } = useM3Theme()
  useLayoutEffect(() => {
    if (theme.source.primary === "#112233") {
      resetTheme()
      leave()
    }
  }, [theme, resetTheme, leave])
  return (
    <button onClick={() => setSeedColor("#112233")}>Edit then reset</button>
  )
}

function ResetOnExit({ mode }: { mode: string }) {
  const [open, setOpen] = useState(true)
  return open ? (
    <M3ThemeProvider storageKey="A" persist={mode !== "memory"}>
      {mode === "layout" ? (
        <ResetBeforeSave leave={() => setOpen(false)} />
      ) : (
        <ThemeActions leave={() => setOpen(false)} />
      )}
    </M3ThemeProvider>
  ) : null
}

export function Theme() {
  const { theme, resetTheme } = useM3Theme()
  return (
    <>
      <output>{theme.source.primary}</output>
      <button onClick={resetTheme}>Reset</button>
    </>
  )
}

function SavedTheme() {
  const { theme } = useM3Theme()
  return <output>{JSON.stringify([theme.source, theme.contrast])}</output>
}

function ImagePicker() {
  const { applyImage, loading, preview, error } = useImageTheme()
  useLayoutEffect(() => {
    Object.assign(window, { applyImage })
  }, [applyImage])
  return <output>{JSON.stringify({ loading, preview, error })}</output>
}

function LayoutTheme({ account }: { account: string }) {
  const { api, beginColorSelection } = useThemeContext()
  const { applyImage } = useImageTheme()
  const { setSeedColor } = api
  const original = useRef({ api, beginColorSelection })
  const mounted = useRef(false)
  useLayoutEffect(() => {
    // A distinct second seed makes a dropped StrictMode replay observable.
    setSeedColor(
      account === "B" ? "#334455" : mounted.current ? "#112233" : "#000000"
    )
    mounted.current = true
    const signal = beginColorSelection()
    if (account === "B") {
      const old = original.current
      old.api.updateTheme({ shapeScale: 2 })
      old.api.setSeedColor("#ffffff")
      old.api.resetTheme()
      Object.assign(window, {
        signal,
        stale: old.beginColorSelection(),
        applyImage,
      })
    }
  }, [account, applyImage, beginColorSelection, setSeedColor])
  return <output>{api.theme.source.primary}</output>
}

function ResizingGroup({ mode }: { mode: string }) {
  const [clicked, setClicked] = useState(false)
  const label = mode === "label"
  return (
    <ButtonGroup variant="standard">
      <Button
        style={{ width: label ? undefined : clicked ? 160 : 100 }}
        onClick={() => setClicked(true)}
      >
        {label && clicked ? "Pause playback" : "Play"}
      </Button>
      <Button style={{ width: 120 }}>Neighbour</Button>
    </ButtonGroup>
  )
}

function Mode() {
  const { mode, resolvedMode } = useColorMode()
  return <output>{mode + "/" + resolvedMode}</output>
}

function AccountMode({ account }: { account: string }) {
  const { setMode, toggleMode } = useColorMode()
  const original = useRef({ setMode, toggleMode })
  useLayoutEffect(() => {
    if (account === "blocked") setMode("dark")
  }, [account, setMode])
  return (
    <>
      <Mode />
      <button onClick={() => original.current.setMode("system")}>
        Old mode
      </button>
      <button onClick={() => original.current.toggleMode()}>Old toggle</button>
    </>
  )
}

function HydratedSeed() {
  const { theme } = useM3Theme()
  const seed = useRef<HTMLOutputElement>(null)
  useLayoutEffect(() => {
    requestAnimationFrame(() => {
      Object.assign(window, { firstSeed: seed.current?.textContent })
    })
  }, [])
  return <output ref={seed}>{theme.source.primary}</output>
}

function ToggleOnMount() {
  const initialToggle = useRef(useColorMode().toggleMode)
  useLayoutEffect(() => initialToggle.current(), [])
  return <Mode />
}

function hydrate(html: string, combined: boolean) {
  const host = document.getElementById("host")!
  host.innerHTML = html
  const Provider = combined ? M3eProvider : ColorModeProvider
  hydrateRoot(
    host,
    <Provider>
      <Mode />
      {combined && <HydratedSeed />}
    </Provider>,
    {
      onRecoverableError: (error) => console.error(error),
    }
  )
}

function Actions() {
  const [undo, setUndo] = useState(0)
  const [submits, setSubmits] = useState(0)
  return (
    <Toaster>
      <button
        style={{ marginLeft: "50%" }}
        onClick={() =>
          toast.add({
            title: "Saved",
            timeout: 0,
            actionProps: {
              children: "Undo",
              onClick: () => setUndo((n) => n + 1),
            },
          })
        }
      >
        Show
      </button>
      <output>
        {undo}/{submits}
      </output>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSubmits((n) => n + 1)
        }}
      >
        <SidebarProvider>
          <Sidebar>
            <SidebarRail />
          </Sidebar>
        </SidebarProvider>
      </form>
    </Toaster>
  )
}

function Inputs() {
  const [day, setDay] = useState(new Date(2026, 7, 14))
  return (
    <>
      <Calendar
        mode="single"
        required
        defaultMonth={day}
        selected={day}
        onSelect={setDay}
      />
      <output>{day.getDate()}</output>
      <Combobox disabled>
        <ComboboxInput aria-label="Root" />
      </Combobox>
      <Field.Root disabled>
        <Combobox>
          <ComboboxInput aria-label="Field" />
        </Combobox>
      </Field.Root>
      <Combobox>
        <ComboboxInput disabled aria-label="Input" />
      </Combobox>
    </>
  )
}

function Time({ hour24 }: { hour24: boolean }) {
  const [value, setValue] = useState({ hours: 9, minutes: 30 })
  const [confirmed, setConfirmed] = useState<TimeValue>()
  return (
    <>
      <TimePicker
        defaultMode="input"
        hour24={hour24}
        value={value}
        onValueChange={setValue}
        onConfirm={setConfirmed}
      />
      <button onClick={() => setValue({ hours: 21, minutes: 30 })}>
        Set evening
      </button>
      <output>{confirmed && confirmed.hours + "/" + confirmed.minutes}</output>
    </>
  )
}

function markRef(node: HTMLElement | null) {
  if (!node) return undefined
  node.dataset.attached = ""
  return () => {
    delete node.dataset.attached
  }
}

function ConsumerRefs({ triggerKey }: { triggerKey: string }) {
  const carousel = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => markRef(carousel.current), [])
  return (
    <>
      <ExpressiveCarousel ref={carousel}>
        <div>One</div>
        <div>Two</div>
      </ExpressiveCarousel>
      <DialogBody ref={markRef} style={{ height: 80 }}>
        <div style={{ height: 320 }}>Content</div>
      </DialogBody>
      <FabMenu ref={markRef}>
        <FabMenuTrigger
          ref={markRef}
          render={<button key={triggerKey} aria-label="Create" />}
        >
          Create
        </FabMenuTrigger>
        <FabMenuContent>
          <FabMenuItem>Note</FabMenuItem>
        </FabMenuContent>
      </FabMenu>
      <SearchView ref={markRef}>
        <SearchResult>Result</SearchResult>
      </SearchView>
    </>
  )
}

const longText = "Review these details before continuing. ".repeat(50)
const august = new Date(2026, 7, 14)
const root = createRoot(document.getElementById("root")!)
function JumpToStart() {
  const { scrollToStart } = useMessageScroller()
  return (
    <button onClick={() => scrollToStart({ behavior: "smooth" })}>Jump</button>
  )
}

const series = [
  {
    graphicalItemId: "hidden",
    type: "none" as const,
    name: "Hidden",
    value: 1,
  },
  { graphicalItemId: "a", name: 0, value: 0 },
  { graphicalItemId: "b", name: "B", value: 2 },
]

const cases = (value: string) => ({
  resetOnExit: <ResetOnExit key={value} mode={value} />,
  nestedPress: (
    <Card interactive onClick={() => (document.title += "c")}>
      <span>Surface</span>
      <Button>
        <span>Save</span>
      </Button>
      <Button disableRipple>Quiet</Button>
    </Card>
  ),
  invalid: (
    <div className="grid gap-10 p-10">
      <Checkbox aria-invalid />
      <Checkbox aria-invalid defaultChecked />
      <RadioGroup defaultValue="b" className="flex gap-10">
        <RadioGroupItem aria-invalid value="a" />
        <RadioGroupItem aria-invalid value="b" />
      </RadioGroup>
    </div>
  ),
  chipDirection: (
    <div dir={value} className="flex flex-col items-start gap-10 p-10">
      <Chip icon={<span>+</span>}>Add</Chip>
      <FilterChip size="md" icon={<span>+</span>}>
        Filter
      </FilterChip>
      <InputChip icon={<span>+</span>} onClick={() => {}} onRemove={() => {}}>
        Both
      </InputChip>
      <InputChip onRemove={() => {}}>Remove only</InputChip>
    </div>
  ),
  selectNames: (
    <>
      <span id="external">External</span>
      <Select>
        <SelectTrigger
          label="Visible"
          supporting="Hint"
          render={(props) => <button {...props} aria-label="Callback" />}
        />
      </Select>
      <Select>
        <SelectTrigger
          label="Fallback"
          render={(props) => <button {...props} />}
        />
      </Select>
      <Select>
        <SelectTrigger
          label="Visible"
          render={(props) => <button {...props} aria-labelledby="external" />}
        />
      </Select>
    </>
  ),
  emptyItems: (
    <>
      <Item dangerouslySetInnerHTML={{ __html: "<strong>Saved</strong>" }} />
      <Item>{0}</Item>
    </>
  ),
  pageActions: (
    <>
      <button>Before</button>
      <PaginationLink isActive onClick={() => (document.title += "2")}>
        2
      </PaginationLink>
      <PaginationLink aria-disabled onClick={() => (document.title += "3")}>
        3
      </PaginationLink>
      <button>After</button>
    </>
  ),
  navigationFocus: (
    <>
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger>Browse</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#current" active>
                Current
              </NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
      <PaginationLink href="#next">Next</PaginationLink>
      <PaginationLink href="#current" isActive size="xl">
        1
      </PaginationLink>
      <PaginationLink
        href="#blocked"
        aria-disabled="true"
        tabIndex={0}
        onClick={(event) => {
          event.currentTarget.dataset.clicked = ""
        }}
      >
        Blocked
      </PaginationLink>
      <Calendar captionLayout="dropdown" />
      <AppBar
        centered
        title="Inbox"
        leading={<button style={{ width: 40 }}>Back</button>}
        trailing={<button style={{ width: 110 }}>Options</button>}
      />
      <AppBar size="medium" title="A longer title for the current project" />
      <AppBar size="large" title="A longer title for the current project" />
    </>
  ),
  scrollControls: (
    <div style={{ width: 320 }}>
      <ExpressiveCarousel dir="rtl" variant="hero" height={80}>
        <div>One</div>
        <input aria-label="Draft" />
        <div>Three</div>
        <div>Four</div>
      </ExpressiveCarousel>
      <Carousel tabIndex={0}>
        <CarouselContent>
          <CarouselItem>
            <input defaultValue="abc" />
            <Tabs defaultValue="a">
              <TabsList activateOnFocus>
                <TabsTrigger value="a">First</TabsTrigger>
                <TabsTrigger value="b">Second</TabsTrigger>
              </TabsList>
            </Tabs>
          </CarouselItem>
          <CarouselItem>Next</CarouselItem>
        </CarouselContent>
        <CarouselNext />
      </Carousel>
      <MessageScrollerProvider defaultScrollPosition="start">
        <MessageScroller style={{ height: 100 }}>
          <MessageScrollerViewport>
            <MessageScrollerContent>
              <MessageScrollerItem style={{ height: 500 }}>
                History
              </MessageScrollerItem>
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
        <JumpToStart />
      </MessageScrollerProvider>
      <ChartContainer
        id={'summary: "a"] #1'}
        config={{ sales: { color: "currentColor" } }}
      >
        <>
          <BarChart data={[]} />
          <ChartTooltipContent
            active
            payload={series}
            formatter={(datum, name, item, index, payload) =>
              payload === series && item === payload[index]
                ? `[${index},${String(name)},${String(datum)}]`
                : "missing"
            }
          />
        </>
      </ChartContainer>
    </div>
  ),
  rtlPress: (
    <div dir="rtl">
      <Icon
        name="favorite"
        fill="auto"
        id="favorite"
        ref={(node) => {
          if (node) node.dataset.attached = ""
        }}
      />
      <SplitButton>Save</SplitButton>
      <Button>Hold</Button>
    </div>
  ),
  navigation: (
    <>
      <Tabs orientation="vertical" defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">First</TabsTrigger>
          <TabsTrigger value="b">Next</TabsTrigger>
          <TabsTrigger value="c" disabled>
            Locked
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <NavigationBar>
        <NavigationBarItem icon="home" label="Home" />
      </NavigationBar>
      <DockedToolbar>
        <button>Start</button>
        <Checkbox aria-label="Pin" />
        <Button variant="filled">Save</Button>
      </DockedToolbar>
      <FloatingToolbar variant="vibrant">
        <RadioGroup defaultValue="a">
          <RadioGroupItem aria-label="A" value="a" />
          <RadioGroupItem aria-label="B" value="b" />
        </RadioGroup>
        <Button variant="filled">Send</Button>
        <Toggle variant="filled" defaultPressed>
          Bold
        </Toggle>
      </FloatingToolbar>
    </>
  ),
  sidebar: (
    <SidebarProvider
      key={value}
      isMobile={value === "mobile"}
      defaultOpen={value !== "icon"}
    >
      <Sidebar
        id="panel"
        aria-label="Destinations"
        className="example"
        collapsible={value === "icon" ? "icon" : "offcanvas"}
      >
        <SidebarMenuButton>
          <svg aria-hidden />
          <span>Inbox</span>
        </SidebarMenuButton>
        <SidebarTrigger />
        <SidebarRail />
      </Sidebar>
      <SidebarTrigger hidden />
      <SidebarTrigger disabled />
      <SidebarTrigger id="available" />
    </SidebarProvider>
  ),
  search: (
    <>
      <button>Outside</button>
      <SearchView variant={value.startsWith("full") ? "fullscreen" : "docked"}>
        <SearchResult hidden>Hidden</SearchResult>
        <div hidden>
          <SearchResult>Hidden group</SearchResult>
        </div>
        {!value && (
          <SearchResult id="first" icon="home">
            Home
          </SearchResult>
        )}
        <SearchResult id="next" hidden={value === "full-hidden"}>
          Work
        </SearchResult>
      </SearchView>
    </>
  ),
  labels: (
    <>
      <Select>
        <SelectTrigger label="Fruit" supporting="Pick one">
          Apple
        </SelectTrigger>
      </Select>
      <Select>
        <SelectTrigger
          label="Visible"
          supporting="Pick two"
          aria-describedby="extra"
          render={<button aria-label="Custom" aria-describedby="hint" />}
        >
          Pear
        </SelectTrigger>
      </Select>
      <span id="hint">Details</span>
      <span id="extra">Extra</span>
      <Tooltip>
        <TooltipTrigger
          delay={0}
          aria-label="Info"
          aria-describedby="extra"
          render={<Button aria-describedby="hint" />}
        >
          ?
        </TooltipTrigger>
        <TooltipTrigger delay={0}>More</TooltipTrigger>
        <TooltipContent
          ref={markRef}
          id={value || undefined}
          hidden={value === "hidden"}
        >
          About fruit
        </TooltipContent>
      </Tooltip>
      <InputChip
        onClick={() => (document.title += "edit")}
        onRemove={() => (document.title += "remove")}
      >
        A
      </InputChip>
      <Toggle selectedIcon={<svg aria-hidden />} selectedLabel={false}>
        Star
      </Toggle>
    </>
  ),
  items: (
    <ItemGroup>
      <Item variant="segmented" data-selected="">
        <ItemTitle>Title</ItemTitle>
        <ItemDescription>Description</ItemDescription>
      </Item>
      <Item
        variant="segmented"
        data-selected="false"
        render={<button type="button" aria-label="Edit" />}
      >
        <ItemMedia>Icon</ItemMedia>Edit
      </Item>
      <Item variant="segmented" interactive aria-disabled="true">
        Disabled
      </Item>
      <Item variant="segmented" render={<button type="button">Own</button>} />
      <Item interactive={!!value}>
        <input aria-label="Draft" />
      </Item>
    </ItemGroup>
  ),
  longDialog: (
    <Dialog key={value} defaultOpen>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Review</DialogTitle>
          {value === "form" && <input aria-label="Name" />}
          <DialogDescription>{longText}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
  longAlert: (
    <AlertDialog defaultOpen>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Review</AlertDialogTitle>
          <AlertDialogDescription>{longText}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction>Confirm</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
  embeddedDialog: (
    <PortalContainer container={document.getElementById("host")}>
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Review</DialogTitle>
          <DialogBody>{longText}</DialogBody>
          <DialogFooter>
            <DialogClose>Done</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PortalContainer>
  ),
  modalDate:
    value === "range" ? (
      <DatePickerModal
        key="range"
        defaultOpen
        mode="range"
        value={{ from: august, to: new Date(2026, 7, 31) }}
      />
    ) : (
      <DatePickerModal
        defaultOpen
        value={august}
        locale="en-US"
        startYear={2030}
        endYear={2040}
      />
    ),
  longSheet: (
    <Sheet key={value} defaultOpen>
      <SheetContent
        side={
          value === "top" || value === "left" || value === "bottom"
            ? value
            : "right"
        }
      >
        <SheetTitle>Review</SheetTitle>
        <p>{longText}</p>
        <SheetFooter>
          <SheetClose>Done</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
  longDrawer: (
    <Drawer
      key={value}
      defaultOpen
      snapPoints={value === "snap" ? [0.5, 1] : undefined}
    >
      <DrawerContent initialFocus={false}>
        <DrawerTitle>Review</DrawerTitle>
        <p>{longText}</p>
        <DrawerFooter>
          <Button>Save</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ),
  anchored: (
    <Dialog defaultOpen>
      <DialogContent initialFocus={false}>
        <DialogTitle>Details</DialogTitle>
        <Popover>
          <PopoverTrigger>Show</PopoverTrigger>
          <PopoverContent>
            <p>{longText}</p>
          </PopoverContent>
        </Popover>
        <HoverCard>
          <HoverCardTrigger href="#preview" delay={0}>
            Preview
          </HoverCardTrigger>
          <HoverCardContent>{longText}</HoverCardContent>
        </HoverCard>
      </DialogContent>
    </Dialog>
  ),
  shortFab: (
    <div
      key={value}
      dir={value}
      style={{
        position: "fixed",
        zIndex: 1,
        bottom: 0,
        insetInlineEnd: 0,
        padding: 16,
      }}
    >
      <FabMenu>
        <FabMenuTrigger />
        <FabMenuContent>
          {Array.from({ length: 6 }, (_, i) => (
            <FabMenuItem key={i}>Create item {i + 1}</FabMenuItem>
          ))}
        </FabMenuContent>
      </FabMenu>
    </div>
  ),
  actions: <Actions />,
  inputs: <Inputs />,
  time: <Time key={value} hour24={value === "24"} />,
  refs: <ConsumerRefs triggerKey={value} />,
  earlyToggle: (
    <ColorModeProvider>
      <ToggleOnMount />
    </ColorModeProvider>
  ),
  snackbar: <SnackbarHost />,
  preferences: (
    <ColorModeProvider storageKey={value} defaultMode="light">
      <AccountMode account={value} />
      <M3ThemeProvider storageKey={`theme-${value}`}>
        <SavedTheme />
      </M3ThemeProvider>
    </ColorModeProvider>
  ),
  imagePicker: (
    <M3ThemeProvider persist={false}>
      <Activity mode={value === "hidden" ? "hidden" : "visible"}>
        <ImagePicker />
      </Activity>
    </M3ThemeProvider>
  ),
  layoutTheme: (
    <StrictMode>
      <Activity mode={value === "hidden" ? "hidden" : "visible"}>
        <M3ThemeProvider storageKey={value === "hidden" ? "B" : value}>
          <LayoutTheme account={value} />
        </M3ThemeProvider>
      </Activity>
    </StrictMode>
  ),
  stacked: (
    <PortalContainer container={document.getElementById("host")}>
      <Sheet defaultOpen>
        <SheetContent side="bottom" className={value}>
          <SheetTitle>Sheet</SheetTitle>
          <input type="checkbox" aria-label="Confirm" />
        </SheetContent>
      </Sheet>
    </PortalContainer>
  ),
  rootSheet: (
    <Sheet defaultOpen>
      <SheetContent side="bottom">
        <SheetTitle>Sheet</SheetTitle>
      </SheetContent>
    </Sheet>
  ),
  resizing: <ResizingGroup key={value} mode={value} />,
  constrained: (
    <>
      <AspectRatio ratio={2} style={{ maxWidth: 200 }} />
      <ButtonGroup variant="standard">
        <Button style={{ width: 100, minWidth: 100 }}>Edge</Button>
        <Button style={{ width: 60, minWidth: 56 }}>A</Button>
      </ButtonGroup>
      <ToggleGroup spacing={2} style={{ marginLeft: 13 }}>
        <ToggleGroupItem value="a" style={{ width: 60, minWidth: 58 }}>
          A
        </ToggleGroupItem>
        <ToggleGroupItem value="b" style={{ width: 100 }}>
          Middle
        </ToggleGroupItem>
        <ToggleGroupItem value="c" style={{ width: 100 }}>
          C
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        spacing={3}
        style={(state) => (state.disabled ? undefined : { marginLeft: 17 })}
      >
        <ToggleGroupItem value="a" style={{ width: 100 }}>
          Floor
        </ToggleGroupItem>
        <ToggleGroupItem
          value="b"
          style={{ width: 60, minWidth: 0, paddingInline: 29, borderWidth: 1 }}
        >
          B
        </ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        orientation="vertical"
        spacing={2}
        style={({ orientation }) =>
          orientation === "vertical" ? { marginLeft: 19 } : undefined
        }
      >
        <ToggleGroupItem value="top">Top</ToggleGroupItem>
        <ToggleGroupItem value="bottom">Bottom</ToggleGroupItem>
      </ToggleGroup>
      <ButtonGroup variant="standard">
        <Button size="md" style={{ width: 120 }}>
          Medium
        </Button>
        <Button size="md" style={{ width: 120 }}>
          A
        </Button>
      </ButtonGroup>
      <ButtonGroup variant="standard">
        <Button style={{ width: 80 }}>A</Button>
        <Button style={{ width: 100, maxWidth: 106 }}>Capped</Button>
        <Button style={{ width: 80 }}>B</Button>
      </ButtonGroup>
    </>
  ),
  accounts: <Accounts />,
  theme: (
    <M3ThemeProvider storageKey={value}>
      <Theme />
    </M3ThemeProvider>
  ),
  panel: (
    <PortalContainer container={document.getElementById("host")}>
      {value === "sheet" ? (
        <Sheet defaultOpen>
          <SheetContent side="bottom">
            <SheetTitle>Sheet</SheetTitle>
          </SheetContent>
        </Sheet>
      ) : (
        <Drawer defaultOpen>
          <DrawerContent>
            <DrawerTitle>Drawer</DrawerTitle>
          </DrawerContent>
        </Drawer>
      )}
    </PortalContainer>
  ),
  pressShapes: (
    <div key={value} data-motion={value}>
      <Button>Send</Button>
      <PaginationLink href="#page">Page</PaginationLink>
      <Button disableRipple>Quiet</Button>
      <Toggle>Star</Toggle>
      <ButtonGroup variant="standard">
        <Button style={{ width: 100 }}>Play</Button>
        <Button style={{ width: 100 }}>Stop</Button>
      </ButtonGroup>
      <ToggleGroup>
        <ToggleGroupItem value="a" style={{ width: 100 }}>
          Left
        </ToggleGroupItem>
        <ToggleGroupItem value="b" style={{ width: 100 }}>
          Right
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  ),
  standard: (
    <ButtonGroup variant="standard">
      <Button
        style={{ width: Number(value), flexShrink: value === "100" ? 0 : 1 }}
      >
        Play
      </Button>
      <Button>Neighbour</Button>
    </ButtonGroup>
  ),
  connected: (
    <>
      <ButtonGroup
        orientation={value === "vertical" ? "vertical" : "horizontal"}
      >
        <Button shape="square">A</Button>
        <Button shape="square">B</Button>
      </ButtonGroup>
      <ToggleGroup
        spacing={0}
        shape="square"
        orientation={value === "vertical" ? "vertical" : "horizontal"}
      >
        <ToggleGroupItem value="a">A</ToggleGroupItem>
        <ToggleGroupItem value="b">B</ToggleGroupItem>
      </ToggleGroup>
    </>
  ),
  controls: (
    <div
      style={{ display: "flex", alignItems: "center", gap: 40, padding: 32 }}
    >
      <Button disabled focusableWhenDisabled variant="elevated">
        Save
      </Button>
      <Fab aria-disabled="true">Add</Fab>
      <Fab size="sm">Edit</Fab>
      <Checkbox disabled />
      <Checkbox disabled indeterminate />
      <Checkbox aria-invalid indeterminate />
      <Checkbox data-disabled="false" />
      <RadioGroup className="w-fit">
        <RadioGroupItem disabled value="a" />
        <RadioGroupItem value="b" data-disabled="false" />
      </RadioGroup>
      <Switch disabled />
      <Switch disabled defaultChecked />
    </div>
  ),
  dropdown: (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger>View</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuCheckboxItem defaultChecked>Grid</DropdownMenuCheckboxItem>
        <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger disabled>More</DropdownMenuSubTrigger>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  context: (
    <ContextMenu>
      <ContextMenuTrigger>View</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuCheckboxItem defaultChecked>Grid</ContextMenuCheckboxItem>
        <ContextMenuSub>
          <ContextMenuSubTrigger disabled>More</ContextMenuSubTrigger>
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenu>
  ),
  menubar: (
    <Menubar>
      <MenubarMenu defaultOpen>
        <MenubarTrigger>View</MenubarTrigger>
        <MenubarContent>
          <MenubarCheckboxItem defaultChecked>Grid</MenubarCheckboxItem>
          <MenubarSub>
            <MenubarSubTrigger disabled>More</MenubarSubTrigger>
          </MenubarSub>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
  select: (
    <Select defaultOpen defaultValue="grid">
      <SelectTrigger>View</SelectTrigger>
      <SelectContent>
        <SelectItem value="grid">Grid</SelectItem>
        <SelectGroup>
          <SelectItem value="list">List</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
  combo: (
    <Combobox defaultValue="Grid" items={["List", "Grid"]}>
      <ComboboxInput aria-label="View" />
      <ComboboxContent>
        <ComboboxList>
          {(item) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
  menu: (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Copy</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  radio: (
    <RadioGroup className="flex w-fit">
      <Label>
        <RadioGroupItem value="a" />A
      </Label>
      <Label>
        <RadioGroupItem value="b" />B
      </Label>
    </RadioGroup>
  ),
  tabs: (
    <div style={{ width: 320 }}>
      <Tabs defaultValue="long">
        <TabsList>
          <TabsTrigger value="long">
            Notification preferences and privacy
          </TabsTrigger>
          <TabsTrigger value="short">Account settings</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  ),
  date: <DatePicker disabled={value === "disabled"} />,
  dateDraft: (
    <DatePicker
      {...(value === "controlled"
        ? { value: new Date(2026, 4, 14) }
        : { defaultValue: new Date(2026, 4, 14) })}
      disabledDates={new Date(2026, 4, 15)}
      onValueChange={(date) => {
        document.title += date?.getDate()
      }}
    />
  ),
  toolbarVisibility: (
    <>
      <button>Before</button>
      <DockedToolbar>
        <span>
          <button>A</button>
        </span>
        <button>B</button>
        <PaginationLink onClick={() => (document.title = "C")}>
          C
        </PaginationLink>
      </DockedToolbar>
      <button>After</button>
    </>
  ),
  fieldset: (
    <DockedToolbar>
      <fieldset disabled>
        <legend>
          <button>Enable</button>
        </legend>
        <button>Locked</button>
      </fieldset>
      <button>Other</button>
    </DockedToolbar>
  ),
  toolbar: (
    <Tabs defaultValue="first">
      <TabsList>
        <TabsTrigger value="first">First</TabsTrigger>
        <TabsTrigger value="next">Next</TabsTrigger>
      </TabsList>
      <TabsContent value="first">Other</TabsContent>
      <TabsContent value="next" keepMounted>
        <DockedToolbar>
          <button disabled={value === "disabled"}>A</button>
          <button>B</button>
        </DockedToolbar>
      </TabsContent>
    </Tabs>
  ),
})
function render(name: keyof ReturnType<typeof cases>, value: string) {
  root.render(cases(value)[name])
}
Object.assign(window, { render, hydrate, snackbar })
