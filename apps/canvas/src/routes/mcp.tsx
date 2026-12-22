import { createFileRoute } from "@tanstack/react-router"
import { Projects } from "@/components/Projects"

export const Route = createFileRoute("/mcp")({
  component: () => <Projects mcp />,
})
