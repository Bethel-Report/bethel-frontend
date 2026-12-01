import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiRequest } from "@/shared/api/client"
import { usePaginatedList } from "@/shared/hooks/use-paginated-list"

export type Notification = {
  id: number
  userNotificationId?: number
  title: string
  content: string
  sourceType: "PUBLICATION" | "FORM" | "REPORT"
  resourceId: number
  bethelId: number | null
  createdAt: string
  seen: boolean
  readAt: string | null
}

const notificationsPath = "/api/notifications"
const unreadCountPath = `${notificationsPath}/unread-count`

export function useNotifications(
  userId: number | undefined,
  pageSize: number,
  enabled = true,
) {
  return usePaginatedList<Notification>(notificationsPath, {
    pageSize,
    enabled: enabled && userId !== undefined,
    queryScope: userId,
  })
}

export function useUnreadNotificationCount(userId: number) {
  return useQuery({
    queryKey: [unreadCountPath, userId],
    queryFn: ({ signal }) => apiRequest<number>(unreadCountPath, { signal }),
    refetchInterval: 60_000,
  })
}

export function useMarkNotificationAsRead(userId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userNotificationId: number) =>
      apiRequest<Notification>(
        `${notificationsPath}/${userNotificationId}/read`,
        {
          method: "PATCH",
        },
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [notificationsPath],
          predicate: ({ queryKey }) => queryKey.at(-1) === userId,
        }),
        queryClient.invalidateQueries({ queryKey: [unreadCountPath, userId] }),
      ])
    },
  })
}
