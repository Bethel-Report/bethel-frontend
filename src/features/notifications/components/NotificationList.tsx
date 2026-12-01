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
  onMarkAsRead,
}: {
  items: Notification[]
  compact?: boolean
  userId?: number
  onMarkAsRead?: (userNotificationId: number) => void
}) {
  const ItemTitle = compact ? "span" : "h2"
  const TitleRow = compact ? "span" : "div"
  const ItemContent = compact ? "span" : "p"

  return (
    <ul className={compact ? "divide-y divide-border" : "flex flex-col gap-4"}>
      {items.map((notification) => {
        const { userNotificationId } = notification
        const canMark =
          !notification.seen && userNotificationId != null && !!onMarkAsRead
        const unreadBadge = !notification.seen && (
          <span
            className={cn(
              "shrink-0 rounded-full bg-secondary px-2 py-0.5 font-medium text-secondary-foreground",
              compact ? "text-xs" : "text-sm",
            )}
          >
            Não lida
          </span>
        )
        const content = (
          <>
            <TitleRow className="flex items-start justify-between gap-3">
              <ItemTitle
                className={cn(
                  "font-medium",
                  compact ? "text-md" : "text-lg",
                  !notification.seen && "font-semibold",
                )}
              >
                {notification.title}
              </ItemTitle>
              {compact && unreadBadge}
            </TitleRow>
            <ItemContent
              className={cn(
                "block whitespace-pre-wrap text-muted-foreground",
                compact ? "text-sm" : "text-md",
              )}
            >
              {notification.content}
            </ItemContent>
          </>
        )

        return (
          <li
            key={notification.id}
            className={cn(
              "break-words",
              compact
                ? !notification.seen && "bg-muted/50"
                : "flex min-w-0 items-start gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-sm",
            )}
          >
            {compact ? (
              <button
                type="button"
                aria-disabled={!canMark}
                onClick={() => {
                  if (canMark) onMarkAsRead(userNotificationId)
                }}
                className={cn(
                  "block w-full space-y-1 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  canMark && "cursor-pointer hover:bg-muted",
                )}
              >
                {content}
              </button>
            ) : (
              <>
                <div className="min-w-0 flex-1 space-y-2">
                  {content}
                  <time
                    dateTime={notification.createdAt}
                    className="block text-sm text-muted-foreground"
                  >
                    {dateFormatter.format(new Date(notification.createdAt))}
                  </time>
                </div>
                {!notification.seen && (
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    {unreadBadge}
                    {userId !== undefined && (
                      <MarkNotificationAsRead
                        userId={userId}
                        userNotificationId={userNotificationId}
                      />
                    )}
                  </div>
                )}
              </>
            )}
          </li>
        )
      })}
    </ul>
  )
}
