import { useState } from "react"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/button"
import { ConfirmationDialog } from "@/shared/components/ui/ConfirmationDialog"
import type { Bethel } from "../api/bethels"
import { useSetBethelActive } from "../api/queries"

export function BethelStatusAction({ bethel }: { bethel: Bethel }) {
  const mutation = useSetBethelActive(bethel.id)
  const [targetActive, setTargetActive] = useState<boolean | null>(null)
  const action = (targetActive ?? !bethel.active) ? "Reativar" : "Desativar"

  return (
    <ConfirmationDialog
      trigger={
        <Button
          type="button"
          variant={bethel.active ? "outline" : "default"}
          className="h-11 px-5"
        >
          {bethel.active ? "Desativar bethel" : "Reativar bethel"}
        </Button>
      }
      open={targetActive !== null}
      onOpenChange={(open) => {
        mutation.reset()
        setTargetActive(open ? !bethel.active : null)
      }}
      title={`${action} bethel?`}
      description={`Confirme se deseja ${action.toLowerCase()} o bethel ${bethel.name}.`}
      confirmLabel={action}
      isPending={mutation.isPending}
      error={
        mutation.error instanceof ApiError
          ? mutation.error.message
          : mutation.isError
            ? "Não foi possível alterar a situação do bethel. Tente novamente."
            : undefined
      }
      onConfirm={() => {
        if (targetActive === null) return
        mutation.mutate(targetActive, {
          onSuccess: () => setTargetActive(null),
        })
      }}
    />
  )
}
