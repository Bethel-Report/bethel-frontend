import { useAuth } from "@/features/auth/hooks/useAuth"
import { Skeleton } from "@/shared/components/skeleton"
import { EmptyState } from "@/shared/components/ui/EmptyState"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import { PageIndicator } from "@/shared/components/ui/PageIndicator"
import { Pagination } from "@/shared/components/ui/Pagination"
import { useNotifications } from "../api/queries"
import { NotificationList } from "../components/NotificationList"

export function NotificationsPage() {
  const { profile } = useAuth()
  const notifications = useNotifications(profile?.id, 20)

  return (
    <section
      aria-labelledby="notifications-title"
      className="w-full max-w-[1280px]"
    >
      <h1
        id="notifications-title"
        className="mb-5 font-display text-xl font-bold"
      >
        Notificações
      </h1>

      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        {notifications.isPending ? (
          <div className="space-y-4 p-4 sm:p-6" role="status">
            <span className="sr-only">Carregando notificações…</span>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : notifications.isError ? (
          <ErrorState
            title="Não foi possível carregar as notificações."
            description={notifications.error?.message ?? "Tente novamente."}
            isRetrying={notifications.isFetching}
            onRetry={() => void notifications.refetch()}
          />
        ) : notifications.totalItems === 0 ? (
          <EmptyState
            title="Nenhuma notificação"
            description="As notificações que você receber aparecerão aqui."
          />
        ) : (
          <>
            <NotificationList
              items={notifications.items}
              userId={profile?.id}
            />
            <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 border-t border-border px-5 text-md text-muted-foreground">
              <PageIndicator
                firstItem={notifications.firstItem}
                lastItem={notifications.lastItem}
                totalItems={notifications.totalItems}
              />
              {notifications.totalPages > 1 && (
                <Pagination
                  ariaLabel="Paginação de notificações"
                  currentPage={notifications.currentPage}
                  totalPages={notifications.totalPages}
                  setPage={notifications.setPage}
                />
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
