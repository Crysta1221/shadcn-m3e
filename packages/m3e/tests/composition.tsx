import { PortalContainer } from "@/components/m3e/portal-container"
import { Sheet, SheetContent, SheetTitle } from "@/components/m3e/sheet"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/m3e/drawer"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/m3e/dropdown-menu"
import { ButtonGroup } from "@/components/m3e/button-group"
import { Button } from "@/components/m3e/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/m3e/toggle-group"
import { Label } from "@/components/m3e/label"
import { RadioGroup, RadioGroupItem } from "@/components/m3e/radio-group"
import { useState, useRef } from "react"
import { createRoot } from "react-dom/client"
import { M3ThemeProvider, useM3Theme } from "@/components/m3e/m3-theme-provider"
import { DatePicker } from "@/components/m3e/date-picker"
import { DockedToolbar } from "@/components/m3e/toolbar"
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

export function Theme() {
  const { theme, resetTheme } = useM3Theme()
  return (
    <>
      <output>{theme.source.primary}</output>
      <button onClick={resetTheme}>Reset</button>
    </>
  )
}

const root = createRoot(document.getElementById("root")!)
const cases = (value: string) => ({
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
Object.assign(window, { render })
