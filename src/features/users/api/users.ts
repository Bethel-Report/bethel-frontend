import type { Admission, Role } from "@/features/auth/types"
import { ApiError, apiRequest } from "@/shared/api/client"

export type UserInput = Admission & { email: string }
export type User = UserInput & { id: number; active: boolean }

export type UserFilters = {
  email?: string
  status?: boolean
  profile?: Role
  bethelId?: number
}

export type PermissionInput = { role: Role; bethelId: number | null }
export type UserPermission = PermissionInput & {
  id: number
  userId: number
  active: boolean
}

export type InvitationInput = { email: string; role: Role; bethelId: number }

type Invitation = {
  id: number
  email: string
  status: "PENDING"
  createdAt: string
  bethelId: number | null
}

export const usersPath = "/api/users"
const permissionsPath = "/api/permissions"

export function getUser(id: number, signal?: AbortSignal) {
  return apiRequest<User>(`${usersPath}/${id}`, { signal })
}

export function updateUser(id: number, input: UserInput) {
  return apiRequest<User>(`${usersPath}/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
}

export function inviteUser(input: InvitationInput) {
  return apiRequest<Invitation>("/api/invitations", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function getUserPermission(id: number, signal?: AbortSignal) {
  try {
    return await apiRequest<UserPermission>(`${permissionsPath}/users/${id}`, {
      signal,
    })
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export function createPermission(userId: number, input: PermissionInput) {
  return apiRequest<UserPermission>(permissionsPath, {
    method: "POST",
    body: JSON.stringify({ ...input, userId }),
  })
}

export function updatePermission(id: number, input: PermissionInput) {
  return apiRequest<UserPermission>(`${permissionsPath}/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
}

export function deletePermission(id: number) {
  return apiRequest<void>(`${permissionsPath}/${id}`, { method: "DELETE" })
}

export function deleteOwnAccount() {
  return apiRequest<void>(`${usersPath}/me/delete`, { method: "DELETE" })
}
