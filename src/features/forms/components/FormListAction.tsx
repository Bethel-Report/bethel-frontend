import { Eye, Pencil } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/shared/components/button"
import type { FormListItem } from "../api/queries"

export function FormListAction({
  form,
  publishedOnly,
  mobile = false,
}: {
  form: FormListItem
  publishedOnly: boolean
  mobile?: boolean
}) {
  if (publishedOnly && !form.openForResponses) return null

  const label = publishedOnly ? "Responder" : "Visualizar"
  const accessibleLabel = `${label} ${form.name}`
  const Icon = publishedOnly ? Pencil : Eye
  const path = `/formularios/${form.id}${publishedOnly ? "/responder" : ""}`

  return (
    <Button
      asChild
      variant="ghost"
      size={mobile ? "default" : "icon"}
      className={
        mobile
          ? "h-12 border border-muted-foreground/10 bg-muted-foreground/5 text-lg"
          : "border border-muted-foreground/10"
      }
    >
      <Link to={path} aria-label={accessibleLabel} title={accessibleLabel}>
        <Icon aria-hidden="true" />
        {mobile && label}
      </Link>
    </Button>
  )
}
