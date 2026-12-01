import { Check } from "lucide-react"
import { Button } from "@/shared/components/button"
import { useMarkNotificationAsRead } from "../api/queries"

export function MarkNotificationAsRead({
  userId,
  userNotificationId,
}: {
  userId: number
  userNotificationId?: number
}) {
  const mark = useMarkNotificationAsRead(userId)

  if (userNotificationId == null) {
    return (
      <p className="text-xs text-muted-foreground">
        Marcação indisponível para esta notificação.
      </p>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2 pt-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={mark.isPending}
        onClick={() => mark.mutate(userNotificationId)}
      >
        <Check aria-hidden="true" />
        {mark.isPending ? "Marcando…" : "Marcar como visualizada"}
      </Button>
      {mark.isError && (
        <p role="alert" className="text-sm text-destructive">
          {mark.error.message}
        </p>
      )}
    </div>
  )
}
