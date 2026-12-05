import { useMutation } from "@tanstack/react-query"
import { Trash2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/button"
import { ConfirmationDialog } from "@/shared/components/ui/ConfirmationDialog"
import { deleteOwnAccount } from "../api/users"

export function DeleteOwnAccountAction() {
  const { logout } = useAuth()
  const [open, setOpen] = useState(false)
  const mutation = useMutation({
    mutationFn: deleteOwnAccount,
    onSuccess: () => {
      toast.success("Conta excluída.")
      return logout()
    },
  })

  return (
    <ConfirmationDialog
      trigger={
        <Button type="button" variant="destructive" className="h-11 px-5">
          <Trash2 aria-hidden="true" className="size-5" />
          Excluir conta
        </Button>
      }
      open={open}
      onOpenChange={(next) => {
        mutation.reset()
        setOpen(next)
      }}
      title="Excluir sua conta?"
      description="Ao confirmar, sua conta será excluída e sua sessão será encerrada."
      confirmLabel="Excluir conta"
      confirmVariant="destructive"
      isPending={mutation.isPending}
      error={
        mutation.error instanceof ApiError
          ? mutation.error.message
          : mutation.isError
            ? "Não foi possível excluir a conta. Tente novamente."
            : undefined
      }
      onConfirm={() => mutation.mutate()}
    />
  )
}
