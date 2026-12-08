import { Eye } from "lucide-react"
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
      <p className="max-w-32 text-right text-sm text-muted-foreground">
        Marcação indisponível para esta notificação.
      </p>
    )
  }

  return (
    <div className="flex shrink-0 flex-col items-end gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={mark.isPending ? "Marcando como lida" : "Marcar como lida"}
        title="Marcar como lida"
        disabled={mark.isPending}
        onClick={() => mark.mutate(userNotificationId)}
      >
        <Eye aria-hidden="true" />
      </Button>
      {mark.isError && (
        <p
          role="alert"
          className="max-w-32 break-words text-right text-md text-destructive"
        >
          {mark.error.message}
        </p>
      )}
    </div>
  )
}
