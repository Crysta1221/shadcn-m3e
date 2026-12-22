import { TextField } from "@/components/m3e/text-field"

export const meta = { title: "Connected expressive fields", layout: "block" }

export default function Demo() {
  return (
    <div className="flex max-w-sm flex-col gap-5">
      <TextField expressive label="Contact name" />
      <div className="flex flex-col gap-0.5">
        <TextField
          variant="filled"
          connected="first"
          label="Street address"
          autoComplete="street-address"
        />
        <TextField
          variant="filled"
          connected="middle"
          label="City"
          autoComplete="address-level2"
        />
        <TextField
          variant="filled"
          connected="last"
          label="Postal code"
          autoComplete="postal-code"
        />
      </div>
    </div>
  )
}
