import { zodResolver } from "@hookform/resolvers/zod"
import { Pencil, Plus, Wallet } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { BethelPicker } from "@/features/bethels/components/BethelPicker"
import { todayAsCalendarDate } from "@/features/bethels/schemas"
import { ApiError } from "@/shared/api/client"
import { Skeleton } from "@/shared/components/skeleton"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import { Button } from "@/shared/components/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/components/form"
import { Input } from "@/shared/components/input"
import { Separator } from "@/shared/components/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/select"
import type { Transaction } from "../api/transactions"
import { useSaveTransaction, useTransaction } from "../api/queries"
import { transactionSchema, type TransactionFormValues } from "../schemas"

const transactionFormSchema = transactionSchema.extend({
  bethelId: z.string().regex(/^[1-9]\d*$/, "Selecione um Bethel."),
})

type TransactionDialogValues = TransactionFormValues & { bethelId: string }

type TransactionDialogProps = {
  transaction?: Transaction
  bethelId?: number
  showLabel?: boolean
}

export function TransactionDialog({
  transaction,
  bethelId,
  showLabel = false,
}: TransactionDialogProps) {
  const [open, setOpen] = useState(false)
  const save = useSaveTransaction(transaction?.id)
  const detail = useTransaction(
    transaction?.bethelId ?? 0,
    open ? (transaction?.id ?? 0) : 0,
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!save.isPending) setOpen(nextOpen)
      }}
    >
      <DialogTrigger asChild>
        {transaction ? (
          <Button
            type="button"
            variant="ghost"
            size={showLabel ? "default" : "icon"}
            className={
              showLabel
                ? "h-12 flex-1 border border-muted-foreground/10 bg-muted-foreground/5 text-lg"
                : "border border-muted-foreground/10"
            }
            aria-label={`Editar ${transaction.description}`}
            title={`Editar ${transaction.description}`}
          >
            <Pencil aria-hidden="true" />
            {showLabel && "Editar"}
          </Button>
        ) : (
          <Button className="h-auto px-4 py-3 text-md">
            <Plus aria-hidden="true" />
            Criar movimentação
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl gap-0 overflow-y-auto border-border bg-card p-0 rounded-lg">
        <DialogHeader className="p-4 pr-12 sm:p-6 sm:pr-12">
          <div className="flex items-start gap-3 text-left">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
              <Wallet aria-hidden="true" className="size-5" />
            </div>
            <div>
              <DialogTitle className="font-display text-lg font-bold leading-tight tracking-[-0.02em]">
                {transaction ? "Editar movimentação" : "Criar movimentação"}
              </DialogTitle>
              <DialogDescription className="mt-1 text-md text-muted-foreground">
                {transaction
                  ? "Atualize os dados da movimentação financeira."
                  : "Informe os dados da nova movimentação financeira."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <Separator />
        {open &&
          (transaction && detail.isError ? (
            <ErrorState
              title="Não foi possível carregar a movimentação."
              description={detail.error.message}
              onRetry={() => void detail.refetch()}
              isRetrying={detail.isFetching}
            />
          ) : transaction && !detail.data ? (
            <Skeleton
              className="m-6 h-48"
              aria-label="Carregando movimentação"
            />
          ) : (
            <TransactionForm
              transaction={detail.data}
              bethelId={bethelId}
              save={save}
              onSaved={() => setOpen(false)}
            />
          ))}
      </DialogContent>
    </Dialog>
  )
}

function TransactionForm({
  transaction,
  bethelId,
  onSaved,
  save,
}: {
  transaction?: Transaction
  bethelId?: number
  onSaved: () => void
  save: ReturnType<typeof useSaveTransaction>
}) {
  const form = useForm<TransactionDialogValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      description: transaction?.description ?? "",
      bethelId: (transaction?.bethelId ?? bethelId)?.toString() ?? "",
      transactionDate: transaction?.transactionDate ?? todayAsCalendarDate(),
      type: transaction?.type,
      amount: transaction?.amount.toFixed(2).replace(".", ",") ?? "",
    },
  })

  async function handleSubmit({
    bethelId: selectedBethel,
    amount,
    ...input
  }: TransactionDialogValues) {
    form.clearErrors()
    try {
      await save.mutateAsync({
        bethelId: transaction?.bethelId ?? bethelId ?? Number(selectedBethel),
        input: { ...input, amount: Number(amount.replace(",", ".")) },
      })
      toast.success(
        transaction ? "Movimentação atualizada." : "Movimentação cadastrada.",
      )
      onSaved()
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = [
          "description",
          "transactionDate",
          "type",
          "amount",
        ] as const
        const invalidFields = fields.filter((name) => error.errors?.[name])
        for (const name of invalidFields) {
          form.setError(name, { message: error.errors?.[name] })
        }
        if (invalidFields.length) return
      }
      form.setError("root", {
        message:
          error instanceof ApiError
            ? error.message
            : "Não foi possível salvar a movimentação.",
      })
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
        <fieldset disabled={save.isPending} className="space-y-4 p-4 sm:p-6">
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-md">
                  Descrição <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    className="h-11 bg-card shadow-none"
                    placeholder="Descreva a movimentação"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {!transaction && bethelId === undefined && (
            <FormField
              control={form.control}
              name="bethelId"
              render={({ field }) => (
                <FormItem>
                  <p className="text-md font-medium">
                    Bethel <span className="text-destructive">*</span>
                  </p>
                  <BethelPicker
                    value={field.value}
                    onChange={field.onChange}
                    disabled={save.isPending}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          <FormField
            control={form.control}
            name="transactionDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-md">
                  Data da movimentação{" "}
                  <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    className="h-11 bg-card shadow-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex flex-col gap-4 sm:flex-row">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem className="w-full">
                  <FormLabel className="text-md">
                    Tipo <span className="text-destructive">*</span>
                  </FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value ?? ""}
                  >
                    <FormControl>
                      <SelectTrigger className="h-11 bg-card shadow-none">
                        <SelectValue placeholder="Selecione o tipo" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="RECEITA">Receita</SelectItem>
                      <SelectItem value="DESPESA">Despesa</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem className="w-full">
                  <FormLabel className="text-md">
                    Valor <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      inputMode="decimal"
                      className="h-11 bg-card shadow-none"
                      placeholder="0,00"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {form.formState.errors.root?.message && (
            <p role="alert" className="text-md text-destructive">
              {form.formState.errors.root.message}
            </p>
          )}
        </fieldset>
        <Separator />
        <div className="flex flex-col-reverse justify-end gap-2 p-4 sm:flex-row sm:gap-4 sm:p-6">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              className="h-11 px-5"
              disabled={save.isPending}
            >
              Cancelar
            </Button>
          </DialogClose>
          <Button type="submit" className="h-11 px-5" disabled={save.isPending}>
            {save.isPending
              ? "Salvando…"
              : transaction
                ? "Salvar alterações"
                : "Cadastrar movimentação"}
          </Button>
        </div>
      </form>
    </Form>
  )
}
