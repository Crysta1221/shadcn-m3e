import { ScrollField } from "@/components/m3e/scroll-field"

export const meta = {
  title: "Looping and bounded fields",
  description: "The month wraps from 12 to 01. The year stops at either end.",
}

export default function Demo() {
  return (
    <>
      <ScrollField label="Month" min={1} max={12} digits={2} loop />
      <ScrollField
        label="Year"
        size="lg"
        min={2020}
        max={2035}
        defaultValue={2026}
      />
    </>
  )
}
