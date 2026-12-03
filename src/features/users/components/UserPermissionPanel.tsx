import { useState } from "react"
import { Pencil, Plus, Trash } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { roleNames } from "@/features/auth/permissions"
import { useBethel } from "@/features/bethels/api/queries"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/dialog"
import { Skeleton } from "@/shared/components/skeleton"
import { ConfirmationDialog } from "@/shared/components/ui/ConfirmationDialog"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import {
  useDeletePermission,
  useSavePermission,
  type useUserPermission,
} from "../api/queries"
import type { UserPermission } from "../api/users"
import { memberRoles, permissionSchema, roles } from "../schemas"
import { BethelPicker } from "@/features/bethels/components/BethelPicker"
import { RoleField } from "./RoleField"
import { UserFormError } from "./UserFormError"

export function UserPermissionPanel({
  query,
}: {
  query: ReturnType<typeof useUserPermission>
}) {
  if (query.isPending) {
    return (
      <div>
        <dt className="sr-only">Permissão</dt>
        <dd>
          <Skeleton className="h-28 w-full" />
        </dd>
      </div>
    )
  }
  if (query.isError) {
    const forbidden =
      query.error instanceof ApiError && query.error.status === 403
    return (
      <div>
        <dt className="sr-only">Permissão</dt>
        <dd>
          <ErrorState
            title={
              forbidden
                ? "Você não tem acesso à permissão deste usuário."
                : "Não foi possível carregar a permissão."
            }
            description={query.error.message}
            onRetry={forbidden ? undefined : () => void query.refetch()}
            isRetrying={query.isFetching}
          />
        </dd>
      </div>
    )
  }
  return <PermissionDetails permission={query.data} />
}

function PermissionDetails({
  permission,
}: {
  permission: UserPermission | null
}) {
  const bethel = useBethel(permission?.bethelId ?? 0)

  return (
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
          {bethel.data?.name ?? permission?.bethelId ?? "Sem Bethel vinculado"}
        </dd>
      </div>
    </>
  )
}

export function RemoveUserPermission({
  permission,
}: {
  permission: UserPermission
}) {
  const [confirming, setConfirming] = useState(false)
  const remove = useDeletePermission(permission.userId, permission.id)

  return (
    <ConfirmationDialog
      trigger={
        <Button type="button" variant="outline" className="h-11 px-5">
          <Trash aria-hidden="true" className="size-5" />
          Remover permissão
        </Button>
      }
      open={confirming}
      onOpenChange={(open) => {
        remove.reset()
        setConfirming(open)
      }}
      title="Remover permissão?"
      description="Confirme a remoção do vínculo de permissão deste usuário."
      confirmLabel="Remover permissão"
      isPending={remove.isPending}
      error={remove.error?.message}
      onConfirm={() =>
        remove.mutate(undefined, {
          onSuccess: () => setConfirming(false),
        })
      }
    />
  )
}

export function ManageUserPermission({
  userId,
  permission,
}: {
  userId: number
  permission: UserPermission | null
}) {
  const [open, setOpen] = useState(false)
  const save = useSavePermission(userId, permission?.id)
  const label = permission ? "Editar permissão" : "Criar permissão"
  const Icon = permission ? Pencil : Plus

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (save.isPending) return
        save.reset()
        setOpen(nextOpen)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="h-11 px-5">
          <Icon aria-hidden="true" className="size-5" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            Defina o perfil de acesso e o Bethel vinculado ao usuário.
          </DialogDescription>
        </DialogHeader>
        <PermissionForm
          permission={permission}
          save={save}
          onClose={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function PermissionForm({
  permission,
  save,
  onClose,
}: {
  permission: UserPermission | null
  save: ReturnType<typeof useSavePermission>
  onClose: () => void
}) {
  const { profile } = useAuth()
  const isGrandCouncil = profile?.permission?.role === "GRANDE_CONSELHO"
  const fixedBethelId = profile?.permission?.bethelId
  const form = useForm({
    resolver: zodResolver(permissionSchema),
    defaultValues: {
      role: permission?.role ?? "MEMBRO_ATIVO",
      bethelId: (permission?.bethelId ?? fixedBethelId)?.toString() ?? "",
    },
  })

  const selectedRole = useWatch({ control: form.control, name: "role" })
  const hasBethel = selectedRole !== "GRANDE_CONSELHO"
  const canChangeBethel = isGrandCouncil && hasBethel

  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit(({ role, bethelId }) => {
        save.mutate(
          {
            role,
            bethelId: role === "GRANDE_CONSELHO" ? null : Number(bethelId),
          },
          {
            onSuccess: onClose,
          },
        )
      })}
    >
      <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <p>Perfil</p>
          <Controller
            control={form.control}
            name="role"
            render={({ field }) => (
              <RoleField
                value={field.value}
                onChange={field.onChange}
                roles={isGrandCouncil ? roles : memberRoles}
                disabled={save.isPending}
              />
            )}
          />
        </div>
        <div className="space-y-2">
          <p>Bethel</p>
          {canChangeBethel ? (
            <Controller
              control={form.control}
              name="bethelId"
              render={({ field }) => (
                <BethelPicker
                  value={field.value}
                  onChange={field.onChange}
                  active
                  disabled={save.isPending}
                />
              )}
            />
          ) : (
            <div className="flex min-h-11 items-center rounded-md border border-input bg-muted px-3 text-md text-muted-foreground">
              {hasBethel
                ? (profile?.permission?.bethelName ?? fixedBethelId)
                : "Sem Bethel vinculado"}
            </div>
          )}
          {hasBethel && form.formState.errors.bethelId && (
            <p role="alert" className="text-destructive">
              {form.formState.errors.bethelId.message}
            </p>
          )}
        </div>
      </fieldset>
      <UserFormError error={save.error} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={save.isPending}
          onClick={onClose}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Salvando…" : "Salvar permissão"}
        </Button>
      </div>
    </form>
  )
}
