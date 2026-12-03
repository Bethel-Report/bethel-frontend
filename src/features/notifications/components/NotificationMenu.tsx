import { useState } from "react"
import { Bell } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/shared/components/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/components/popover"
import {
  useMarkNotificationAsRead,
  useNotifications,
  useUnreadNotificationCount,
} from "../api/queries"
import { NotificationList } from "./NotificationList"

export function NotificationMenu({ userId }: { userId: number }) {
  const [open, setOpen] = useState(false)
  const count = useUnreadNotificationCount(userId).data ?? 0
  const notifications = useNotifications(userId, 10, open)
  const mark = useMarkNotificationAsRead(userId)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            count > 0 ? `Notificações (${count} não lidas)` : "Notificações"
          }
        >
          <Bell aria-hidden="true" />
          {count > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground"
            >
              {count > 99 ? "99+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        aria-labelledby="notification-menu-title"
        className="flex max-h-[var(--radix-popover-content-available-height)] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden border-none p-0"
      >
        <h2
          id="notification-menu-title"
          className="border-b border-border px-4 py-3 font-display font-bold"
        >
          Notificações recentes
        </h2>
        <div className="min-h-0 max-h-96 overflow-y-auto overscroll-contain">
          {notifications.isPending ? (
            <p role="status" className="p-4 text-sm text-muted-foreground">
              Carregando notificações…
            </p>
          ) : notifications.isError ? (
            <div className="space-y-2 p-4">
              <p role="alert" className="text-sm">
                Não foi possível carregar as notificações.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={notifications.isFetching}
                onClick={() => void notifications.refetch()}
              >
                Tentar novamente
              </Button>
            </div>
          ) : notifications.items.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              Você ainda não recebeu notificações.
            </p>
          ) : (
            <NotificationList
              items={notifications.items}
              compact
              onMarkAsRead={mark.isPending ? undefined : mark.mutate}
            />
          )}
          {mark.isError && (
            <p role="alert" className="px-4 py-2 text-sm text-destructive">
              {mark.error.message}
            </p>
          )}
        </div>
        <div className="border-t border-border p-2">
          <Button asChild variant="ghost" className="w-full">
            <Link to="/notificacoes" onClick={() => setOpen(false)}>
              Ver todas as notificações
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
