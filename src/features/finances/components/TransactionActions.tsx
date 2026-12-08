import { useState } from "react"
import { toast } from "sonner"
import { ApiError } from "@/shared/api/client"
import { Trash } from "lucide-react"
import { Button } from "@/shared/components/button"
import { ConfirmationDialog } from "@/shared/components/ui/ConfirmationDialog"
import type { Transaction } from "../api/transactions"
import { useDeleteTransaction } from "../api/queries"
import { TransactionDialog } from "./TransactionDialog"

type TransactionActionsProps = {
  transaction: Transaction
  showLabels?: boolean
}

export function TransactionActions({
  transaction,
  showLabels = false,
}: TransactionActionsProps) {
  const [open, setOpen] = useState(false)
  const removal = useDeleteTransaction(transaction.bethelId, transaction.id)

  function handleOpenChange(nextOpen: boolean) {
    removal.reset()
    setOpen(nextOpen)
  }

  async function handleRemove() {
    try {
      await removal.mutateAsync()
      setOpen(false)
      toast.success("Movimentação removida.")
    } catch {
      // The mutation error is displayed in the confirmation dialog.
    }
  }

  return (
    <div
      className={
        showLabels
          ? "flex w-full gap-2"
          : "flex items-center justify-center gap-1"
      }
    >
      <TransactionDialog transaction={transaction} showLabel={showLabels} />
      <ConfirmationDialog
        trigger={
          <Button
            type="button"
            variant="ghost"
            size={showLabels ? "default" : "icon"}
            className={
              showLabels
                ? "h-12 flex-1 border border-destructive/20 bg-destructive/5 text-lg text-destructive"
                : "border border-muted-foreground/10 text-destructive"
            }
            aria-label={`Remover ${transaction.description}`}
            title={`Remover ${transaction.description}`}
          >
            <Trash aria-hidden="true" />
            {showLabels && "Remover"}
          </Button>
        }
        open={open}
        onOpenChange={handleOpenChange}
        title="Remover movimentação?"
        description={`A movimentação “${transaction.description}” será excluída definitivamente.`}
        confirmLabel="Remover movimentação"
        isPending={removal.isPending}
        error={
          removal.error instanceof ApiError
            ? removal.error.message
            : removal.isError
              ? "Não foi possível remover a movimentação."
              : undefined
        }
        onConfirm={() => void handleRemove()}
      />
    </div>
  )
}
