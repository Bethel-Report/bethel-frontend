import { Pencil } from "lucide-react"
import { Link } from "react-router"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { canAccess, roleNames } from "@/features/auth/permissions"
import { Button } from "@/shared/components/button"
import { DeleteOwnAccountAction } from "../components/DeleteOwnAccountAction"
import { UserDetailsLayout } from "../components/UserDetailsLayout"

export function ProfilePage() {
  const { profile } = useAuth()

  if (!profile) return null

  const permission = profile.permission
  const canDeleteAccount = permission?.role !== "GRANDE_CONSELHO"
  const editPath = `/membros/${profile.id}/editar`
  const canEdit =
    canAccess(permission?.role, editPath) &&
    (permission?.role === "GRANDE_CONSELHO" || permission?.bethelId != null)

  return (
    <section className="w-full max-w-[1280px]" aria-label="Meu perfil">
      <UserDetailsLayout
        user={profile}
        membership={
          <>
            <div>
              <dt className="text-md text-muted-foreground">Perfil</dt>
              <dd className="text-lg font-medium">
                {permission
                  ? roleNames[permission.role]
                  : "Usuário sem permissão vinculada."}
              </dd>
            </div>
            <div>
              <dt className="text-md text-muted-foreground">Bethel</dt>
              <dd className="text-lg font-medium">
                {permission?.bethelName ??
                  permission?.bethelId ??
                  "Sem Bethel vinculado"}
              </dd>
            </div>
          </>
        }
        actions={
          (canEdit || canDeleteAccount) && (
            <>
              {canEdit && (
                <Button asChild className="h-11 px-5">
                  <Link to={editPath} state={{ fromProfile: true }}>
                    <Pencil aria-hidden="true" className="size-5" />
                    Editar perfil
                  </Link>
                </Button>
              )}
              {canDeleteAccount && <DeleteOwnAccountAction />}
            </>
          )
        }
      />
    </section>
  )
}
