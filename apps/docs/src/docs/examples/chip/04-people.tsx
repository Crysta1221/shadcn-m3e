import { InputChip } from "@/components/m3e/chip"

export const meta = {
  title: "People chips",
  description: "People stay fully rounded in both states.",
}

export default function Demo() {
  return (
    <>
      <InputChip person icon="person">
        Sam
      </InputChip>
      <InputChip person selected icon="person">
        Alex
      </InputChip>
    </>
  )
}
