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
