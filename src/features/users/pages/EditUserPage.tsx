import { useLocation, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { ApiError } from "@/shared/api/client"
import { Back } from "@/shared/components/ui/Back"
import { Card, CardContent, CardHeader } from "@/shared/components/card"
import { Skeleton } from "@/shared/components/skeleton"
import { useUser, useUserPermission } from "../api/queries"
import type { User } from "../api/users"
import { PermissionForm } from "../components/UserPermissionPanel"
import { UserProfileForm } from "../components/UserProfileForm"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import { EmptyState } from "@/shared/components/ui/EmptyState"

export function EditUserPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { state } = useLocation()
  const userId = Number(id)
  const query = useUser(userId)
  const status =
    query.error instanceof ApiError ? query.error.status : undefined
  const notFound =
    !Number.isSafeInteger(userId) || userId <= 0 || status === 404

  const detailsPath = `/membros/${userId}`

  function goBack() {
    if (state?.fromUserDetails === detailsPath) {
      navigate(-1)
      return
    }
    navigate(notFound || query.isError ? "/membros" : detailsPath, {
      replace: true,
    })
  }

  return (
    <section
      aria-labelledby={
        query.data && !query.isError ? "edit-user-title" : undefined
      }
      className="w-full max-w-[1280px]"
    >
      <Back onBack={goBack} />
      {notFound ? (
        <EmptyState
          title="Membro não encontrado"
          description="Confira o endereço ou selecione outro membro."
        />
      ) : query.isError ? (
        <ErrorState
          title="Não foi possível carregar o usuário."
          description={query.error.message}
          onRetry={
            status === 401 || status === 403
              ? undefined
              : () => void query.refetch()
          }
          isRetrying={query.isFetching}
        />
      ) : query.isPending ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-70 w-full" />
        </div>
      ) : (
        <EditUser key={query.data.id} user={query.data} onClose={goBack} />
      )}
    </section>
  )
}

function EditUser({ user, onClose }: { user: User; onClose: () => void }) {
  const permission = useUserPermission(user.id)

  return (
    <div className="space-y-4">
      <UserProfileForm
        user={user}
        onCancel={onClose}
        onSaved={() => {
          toast.success("Cadastro atualizado.")
          onClose()
        }}
      />
      {permission.data && (
        <Card className="w-full rounded-lg border-border shadow-sm">
          <CardHeader className="p-4 sm:p-6">
            <h2 className="font-display text-lg font-bold">Editar permissão</h2>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            <PermissionForm permission={permission.data} onClose={onClose} />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
