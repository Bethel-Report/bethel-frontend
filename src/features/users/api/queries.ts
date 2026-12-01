import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { ApiError } from "@/shared/api/client"
import { usePaginatedList } from "@/shared/hooks/use-paginated-list"
import {
  createPermission,
  deletePermission,
  getUser,
  getUserPermission,
  inviteUser,
  updatePermission,
  updateUser,
  usersPath,
  type PermissionInput,
  type User,
  type UserFilters,
  type UserInput,
  type UserPermission,
} from "./users"

const userKeys = {
  lists: [usersPath] as const,
  detail: (id: number) => ["users", "detail", id] as const,
  permission: (id: number) => ["users", "permission", id] as const,
}

function retry(count: number, error: Error) {
  return count < 1 && !(error instanceof ApiError && error.status < 500)
}

export function useUsers(filters: UserFilters, pageSize: number) {
  return usePaginatedList<User>(usersPath, { filters, pageSize })
}

export type UsersQuery = ReturnType<typeof useUsers>

export function useUser(id: number) {
  return useQuery({
    queryKey: userKeys.detail(id),
    queryFn: ({ signal }) => getUser(id, signal),
    enabled: Number.isSafeInteger(id) && id > 0,
    retry,
  })
}

export function useUserPermission(id: number) {
  return useQuery({
    queryKey: userKeys.permission(id),
    queryFn: ({ signal }) => getUserPermission(id, signal),
    retry,
  })
}

export function useSaveUser(id: number) {
  const { profile, updateProfile } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UserInput) => updateUser(id, input),
    onSuccess: async (user) => {
      const queryKey = userKeys.detail(id)
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, user)
      if (profile?.id === user.id) updateProfile({ ...profile, ...user })
      await queryClient.invalidateQueries({ queryKey: userKeys.lists })
    },
  })
}

export function useInviteUser() {
  return useMutation({ mutationFn: inviteUser })
}

export function useSavePermission(userId: number, permissionId?: number) {
  const syncPermission = useSyncPermission(userId)

  return useMutation({
    mutationFn: (input: PermissionInput) =>
      permissionId === undefined
        ? createPermission(userId, input)
        : updatePermission(permissionId, input),
    onSuccess: syncPermission,
  })
}

export function useDeletePermission(userId: number, permissionId: number) {
  const syncPermission = useSyncPermission(userId)

  return useMutation({
    mutationFn: () => deletePermission(permissionId),
    onSuccess: () => syncPermission(null),
  })
}

function useSyncPermission(userId: number) {
  const { profile, reload } = useAuth()
  const queryClient = useQueryClient()

  return async (permission: UserPermission | null) => {
    if (
      profile?.id === userId &&
      (permission?.role !== profile.permission?.role ||
        permission?.bethelId !== profile.permission?.bethelId)
    ) {
      queryClient.clear()
      await reload()
      return
    }

    const queryKey = userKeys.permission(userId)
    await queryClient.cancelQueries({ queryKey })
    queryClient.setQueryData(queryKey, permission)
    await queryClient.invalidateQueries({ queryKey: userKeys.lists })
  }
}
