import { cn } from "@/lib/utils"
import type { Notification } from "../api/queries"
import { MarkNotificationAsRead } from "./MarkNotificationAsRead"

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
})

export function NotificationList({
  items,
  compact = false,
  userId,
}: {
  items: Notification[]
  compact?: boolean
  userId?: number
}) {
  const ItemTitle = compact ? "h3" : "h2"

  return (
    <ul className="divide-y divide-border">
      {items.map((notification) => (
        <li
          key={notification.id}
          className={cn(
            "space-y-1 break-words",
            compact ? "px-4 py-3" : "p-4 sm:px-6",
            !notification.seen && "bg-muted/50",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <ItemTitle
              className={cn(
                "text-md font-medium",
                !notification.seen && "font-semibold",
              )}
            >
              {notification.title}
            </ItemTitle>
            {!notification.seen && (
              <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                Não lida
              </span>
            )}
          </div>
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">
            {notification.content}
          </p>
          <time
            dateTime={notification.createdAt}
            className="block text-xs text-muted-foreground"
          >
            {dateFormatter.format(new Date(notification.createdAt))}
          </time>
          {!notification.seen && userId !== undefined && (
            <MarkNotificationAsRead
              userId={userId}
              userNotificationId={notification.userNotificationId}
            />
          )}
        </li>
      ))}
    </ul>
  )
}
