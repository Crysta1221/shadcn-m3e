import { Ripple } from "@/components/m3e/ripple"

export const meta = {
  title: "Pointer and keyboard feedback",
  description:
    "Press near an edge to see where the ripple starts. Focus the button and hold Space to start it in the center.",
}

export default function Demo() {
  return (
    <button
      type="button"
      className="state-layer relative cursor-pointer overflow-hidden rounded-xl bg-secondary-container px-8 py-5 text-label-large text-on-secondary-container focus-ring"
    >
      <Ripple />
      Press anywhere
    </button>
  )
}
