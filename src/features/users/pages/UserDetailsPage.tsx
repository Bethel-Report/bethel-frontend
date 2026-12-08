import { Pencil } from "lucide-react"
import { Link, useParams } from "react-router"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/button"
import { Skeleton } from "@/shared/components/skeleton"
import { Back } from "@/shared/components/ui/Back"
import { useUser, useUserPermission } from "../api/queries"
import type { User } from "../api/users"
import { UserDetailsLayout } from "../components/UserDetailsLayout"
import {
  ManageUserPermission,
  RemoveUserPermission,
  UserPermissionPanel,
} from "../components/UserPermissionPanel"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import { EmptyState } from "@/shared/components/ui/EmptyState"

export function UserDetailsPage() {
  const { id } = useParams()
  const userId = Number(id)
  const query = useUser(userId)
  const status =
    query.error instanceof ApiError ? query.error.status : undefined

  const notFound =
    !Number.isSafeInteger(userId) || userId <= 0 || status === 404

  return (
    <section className="w-full max-w-[1280px]">
      <Back />
      {notFound ? (
        <EmptyState
          title="Membro não encontrado"
          description="Confira o endereço ou volte para selecionar outro membro."
        />
      ) : query.isError ? (
        <ErrorState
          title={
            status === 403
              ? "Você não tem acesso a este usuário."
              : "Não foi possível carregar o usuário."
          }
          description={query.error.message}
          onRetry={
            status === 403 || status === 401
              ? undefined
              : () => void query.refetch()
          }
          isRetrying={query.isFetching}
        />
      ) : query.isPending ? (
        <div className="flex flex-col lg:flex-row items-start gap-4">
          <Skeleton className="flex-1 h-120" />
          <Skeleton className="w-[350px] h-[390px]" />
        </div>
      ) : (
        <UserDetails key={query.data.id} user={query.data} />
      )}
    </section>
  )
}

function UserDetails({ user }: { user: User }) {
  const permission = useUserPermission(user.id)

  return (
    <UserDetailsLayout
      user={user}
      membership={<UserPermissionPanel query={permission} />}
      actions={
        <>
          {permission.data && (
            <RemoveUserPermission permission={permission.data} />
          )}
          {permission.isSuccess && (permission.data || user.active) && (
            <ManageUserPermission
              userId={user.id}
              permission={permission.data}
            />
          )}
          <Button asChild className="h-11 px-5">
            <Link
              to={`/membros/${user.id}/editar`}
              state={{ fromUserDetails: `/membros/${user.id}` }}
            >
              <Pencil aria-hidden="true" className="size-5" />
              Editar membro
            </Link>
          </Button>
        </>
      }
    />
  )
}
