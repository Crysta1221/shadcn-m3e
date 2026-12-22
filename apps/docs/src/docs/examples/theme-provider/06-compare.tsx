import { useState } from "react"

import { Button } from "@/components/m3e/button"
import { M3ThemeScope } from "@/components/m3e/m3-theme-scope"
import { Shape } from "@/components/m3e/shape"

export const meta = {
  title: "Compare color schemes",
  description:
    "Pick one seed and compare primary, secondary and tertiary colors across three schemes. Change the color spec to see which roles shift. The page theme stays the same.",
  layout: "block",
}

const schemes = [
  { variant: "tonalSpot", label: "Tonal spot" },
  { variant: "expressive", label: "Expressive" },
  { variant: "vibrant", label: "Vibrant" },
] as const

export default function Demo() {
  const [primary, setPrimary] = useState("#00796b")
  const [spec, setSpec] = useState<"2021" | "2025">("2025")

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="mr-auto flex items-center gap-2 text-label-large">
          Seed
          <input
            type="color"
            value={primary}
            onChange={(event) => setPrimary(event.target.value)}
            className="size-10 cursor-pointer bg-transparent"
          />
          {primary.toUpperCase()}
        </label>
        {(["2021", "2025"] as const).map((year) => (
          <Button
            key={year}
            variant={spec === year ? "filled" : "outlined"}
            aria-pressed={spec === year}
            onClick={() => setSpec(year)}
          >
            {year}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3">
        {schemes.map(({ variant, label }) => (
          <M3ThemeScope
            key={variant}
            source={{ primary }}
            variant={variant}
            spec={spec}
            className="rounded-xl"
          >
            <div className="flex flex-col gap-4 rounded-xl bg-primary-container p-4 text-on-primary-container">
              <p className="text-title-medium">{label}</p>
              <div className="flex justify-center gap-1">
                <Shape
                  name="soft-burst"
                  className="bg-primary"
                  title="Primary"
                />
                <Shape
                  name="4-leaf-clover"
                  className="bg-secondary"
                  title="Secondary"
                />
                <Shape
                  name="9-sided-cookie"
                  className="bg-tertiary"
                  title="Tertiary"
                />
              </div>
            </div>
          </M3ThemeScope>
        ))}
      </div>
    </div>
  )
}
