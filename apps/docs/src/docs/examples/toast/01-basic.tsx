import { Button } from "@/components/m3e/button"
import { Toaster, toast } from "@/components/m3e/toast"

export const meta = {
  title: "Temporary notification",
  description:
    "Show a success message. Close it manually or let it disappear after five seconds.",
}

export default function Demo() {
  return (
    <Toaster>
      <Button
        onClick={() => toast.add({ title: "Changes saved", type: "success" })}
      >
        Show toast
      </Button>
    </Toaster>
  )
}
