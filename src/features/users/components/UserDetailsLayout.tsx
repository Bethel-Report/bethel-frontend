import type { ReactNode } from "react"
import { Camera, Landmark, UserRound } from "lucide-react"
import { Card, CardContent } from "@/shared/components/card"
import { Separator } from "@/shared/components/separator"
import { StatusBadge } from "@/shared/components/ui/StatusBadge"
import type { User } from "../api/users"
import { UserAvatar } from "./UserAvatar"

export function UserDetailsLayout({
  user,
  membership,
  actions,
}: {
  user: Pick<User, "name" | "email" | "active">
  membership: ReactNode
  actions?: ReactNode
}) {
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
              {membership}
              <div>
                <dt className="text-md text-muted-foreground">Situação</dt>
                <dd>
                  <StatusBadge status={user.active ? "Ativo" : "Inativo"} />
                </dd>
              </div>
            </dl>
          </section>
        </CardContent>
        {actions && (
          <>
            <Separator />
            <div className="flex flex-col-reverse flex-wrap justify-end gap-2 p-4 sm:flex-row sm:gap-4 sm:p-6">
              {actions}
            </div>
          </>
        )}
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
