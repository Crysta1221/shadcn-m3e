import { useState } from "react"
import { ScrollField } from "@/components/m3e/scroll-field"

export const meta = {
  title: "Distance",
  description:
    "Swipe or tap a neighbor to change the distance. Tap the center to type.",
}

export default function Demo() {
  const [distance, setDistance] = useState(125)
  return (
    <div className="flex flex-col items-center gap-2">
      <ScrollField
        label="Distance in meters"
        size="md"
        min={50}
        max={500}
        step={25}
        value={distance}
        onValueChange={setDistance}
      />
      <output className="text-label-large">{distance} m</output>
    </div>
  )
}
