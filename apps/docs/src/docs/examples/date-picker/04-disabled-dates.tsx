import { DatePicker } from "@/components/m3e/date-picker"

export const meta = {
  title: "Weekdays only",
  description:
    "Enter 05/16/2026, a Saturday, then pick May 14 again to clear the error.",
}

export default function Demo() {
  return (
    <DatePicker
      label="Appointment"
      defaultValue={new Date(2026, 4, 14)}
      disabledDates={{ dayOfWeek: [0, 6] }}
    />
  )
}
