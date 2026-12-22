import { TimePicker } from "@/components/m3e/time-picker"

export const meta = {
  title: "Scroll time picker",
  description:
    "Scroll the hours and minutes independently. Use the keyboard button to switch to direct entry.",
}

export default function Demo() {
  return (
    <>
      <TimePicker
        inline
        defaultMode="scroll"
        defaultValue={{ hours: 7, minutes: 30 }}
      />
      <TimePicker
        inline
        defaultMode="scroll"
        hour24
        defaultValue={{ hours: 23, minutes: 59 }}
      />
    </>
  )
}
