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
  const notifications = useNotifications(profile?.id, 10)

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

      {notifications.isPending ? (
        <div className="flex flex-col gap-4" role="status">
          <span className="sr-only">Carregando notificações…</span>
          <Skeleton className="h-36 rounded-lg" />
          <Skeleton className="h-36 rounded-lg" />
          <Skeleton className="h-36 rounded-lg" />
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
          <NotificationList items={notifications.items} userId={profile?.id} />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-md text-muted-foreground">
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
    </section>
  )
}
