import { PortalContainer } from "@/components/m3e/portal-container"
import { Sheet, SheetContent, SheetTitle } from "@/components/m3e/sheet"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/m3e/drawer"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/m3e/dropdown-menu"
import { Label } from "@/components/m3e/label"
import { RadioGroup, RadioGroupItem } from "@/components/m3e/radio-group"
import { createRoot } from "react-dom/client"
import { M3ThemeProvider, useM3Theme } from "@/components/m3e/m3-theme-provider"
import { DatePicker } from "@/components/m3e/date-picker"
import { DockedToolbar } from "@/components/m3e/toolbar"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/m3e/tabs"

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
