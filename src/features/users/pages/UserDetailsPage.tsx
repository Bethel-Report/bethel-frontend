import { Camera, Landmark, Pencil, UserRound } from "lucide-react"
import { Link, useParams } from "react-router"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/button"
import { Card, CardContent } from "@/shared/components/card"
import { Separator } from "@/shared/components/separator"
import { Skeleton } from "@/shared/components/skeleton"
import { Back } from "@/shared/components/ui/Back"
import { StatusBadge } from "@/shared/components/ui/StatusBadge"
import { useUser, useUserPermission } from "../api/queries"
import type { User } from "../api/users"
import { UserAvatar } from "../components/UserAvatar"
import {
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
    <div className="flex flex-col lg:flex-row items-start gap-4">
      <Card className="w-full lg:w-fit flex flex-1 flex-col overflow-hidden rounded-lg border-border shadow-sm p-0">
        <CardContent className="w-full flex flex-col gap-4 p-4 sm:p-6">
          <section
            aria-labelledby="personal-data-title"
            className="w-full space-y-4"
          >
            <div className="flex items-center gap-2">
              <UserRound aria-hidden="true" className="size-5 text-primary" />
              <h2
                id="personal-data-title"
                className="font-display text-lg font-bold"
              >
                Dados pessoais
              </h2>
            </div>
            <dl className="space-y-4">
              <div>
                <dt className="text-md text-muted-foreground">Nome completo</dt>
                <dd className="text-lg font-medium">{user.name}</dd>
              </div>
              <div>
                <dt className="text-md text-muted-foreground">E-mail</dt>
                <dd className="break-all text-lg font-medium">{user.email}</dd>
              </div>
            </dl>
          </section>

          <Separator />

          <section
            aria-labelledby="membership-title"
            className="w-full space-y-4"
          >
            <div className="flex items-center gap-2">
              <Landmark aria-hidden="true" className="size-5 text-primary" />
              <h2
                id="membership-title"
                className="font-display text-lg font-bold"
              >
                Vínculo no sistema
              </h2>
            </div>
            <dl className="space-y-4">
              <UserPermissionPanel query={permission} />
              <div>
                <dt className="text-md text-muted-foreground">Situação</dt>
                <dd>
                  <StatusBadge status={user.active ? "Ativo" : "Inativo"} />
                </dd>
              </div>
            </dl>
          </section>
        </CardContent>
        <Separator />
        <div className="flex flex-wrap justify-end gap-2 sm:gap-4 p-4 sm:p-6 flex-col-reverse sm:flex-row">
          {permission.data && (
            <RemoveUserPermission permission={permission.data} />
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
        </div>
      </Card>

      <Card className="w-full lg:w-fit flex flex-col gap-4 overflow-hidden rounded-lg border-border shadow-sm p-4 sm:p-6">
        <div className="flex items-center gap-2">
          <Camera aria-hidden="true" className="size-5 text-primary" />
          <h2 className="font-display text-lg font-bold">Imagem de perfil</h2>
        </div>
        <UserAvatar
          name={user.name}
          className="m-auto aspect-square size-[300px] max-w-full"
          fallbackClassName="text-[120px]"
        />
      </Card>
    </div>
  )
}
