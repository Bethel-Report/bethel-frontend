import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Copy, Lock, Pencil, Send } from "lucide-react"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { Button } from "@/shared/components/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/dialog"
import { ConfirmationDialog } from "@/shared/components/ui/ConfirmationDialog"
import {
  useChangeFormStatus,
  useCloneForm,
  type FormDetails,
} from "../api/queries"
import { formErrorMessage } from "../form-model"
import { Form } from "@/shared/components/form"
import {
  formMetadataDefaults,
  formMetadataSchema,
  toFormMetadata,
  type FormMetadataValues,
} from "../schemas"
import { FormMetadataFields } from "./FormMetadataFields"

export function FormActions({ form }: { form: FormDetails }) {
  const isDraft = form.status === "DRAFT"
  const missingPublicationData =
    isDraft && (!form.openingDate || !form.closingDate || !form.fields.length)

  return (
    <div className="space-y-3 p-4 sm:p-6">
      <div className="flex flex-col-reverse flex-wrap justify-end gap-2 sm:flex-row sm:gap-4">
        {isDraft && (
          <Button asChild variant="outline" className="h-11 px-5">
            <Link to={`/formularios/${form.id}/estrutura`}>
              <Pencil aria-hidden="true" className="size-5" /> Editar formulário
            </Link>
          </Button>
        )}
        <CloneFormDialog form={form} />
        {form.status !== "CLOSED" && (
          <ChangeStatusDialog
            key={form.status}
            formId={form.id}
            action={isDraft ? "publish" : "close"}
            disabled={missingPublicationData}
          />
        )}
      </div>
      {missingPublicationData && (
        <p className="text-right text-sm text-muted-foreground">
          Para publicar, informe as datas de abertura e encerramento e adicione
          pelo menos um campo.
        </p>
      )}
    </div>
  )
}

function ChangeStatusDialog({
  formId,
  action,
  disabled,
}: {
  formId: number
  action: "publish" | "close"
  disabled: boolean
}) {
  const [open, setOpen] = useState(false)
  const mutation = useChangeFormStatus(formId)
  const publishing = action === "publish"
  const label = publishing ? "Publicar formulário" : "Encerrar formulário"
  const Icon = publishing ? Send : Lock

  async function confirm() {
    try {
      await mutation.mutateAsync(action)
      setOpen(false)
      toast.success(
        publishing ? "Formulário publicado." : "Formulário encerrado.",
      )
    } catch {
      // O diálogo exibe o erro da mutation e permite tentar novamente.
    }
  }

  return (
    <ConfirmationDialog
      trigger={
        <Button type="button" className="h-11 px-5" disabled={disabled}>
          <Icon aria-hidden="true" className="size-5" /> {label}
        </Button>
      }
      open={open}
      onOpenChange={(next) => {
        mutation.reset()
        setOpen(next)
      }}
      title={label}
      description={
        publishing
          ? "A publicação notifica os usuários elegíveis e bloqueia a edição do formulário."
          : "O encerramento interrompe o preenchimento regular deste formulário."
      }
      confirmLabel={label}
      onConfirm={() => void confirm()}
      isPending={mutation.isPending}
      error={mutation.error ? formErrorMessage(mutation.error) : undefined}
    />
  )
}

function CloneFormDialog({ form }: { form: FormDetails }) {
  const [open, setOpen] = useState(false)
  const clone = useCloneForm(form.id)
  const navigate = useNavigate()
  const defaults = formMetadataDefaults({
    name: `Cópia de ${form.name}`.slice(0, 200),
    referenceYear: form.referenceYear,
    openingDate: null,
    closingDate: null,
  })
  const editor = useForm<FormMetadataValues>({
    resolver: zodResolver(formMetadataSchema),
    defaultValues: defaults,
  })
  const { isSubmitting, errors } = editor.formState

  async function handleSubmit(values: FormMetadataValues) {
    editor.clearErrors()
    try {
      const result = await clone.mutateAsync(toFormMetadata(values))
      setOpen(false)
      toast.success("Formulário clonado como rascunho.")
      navigate(`/formularios/${result.id}`)
    } catch (cause) {
      editor.setError("root", { message: formErrorMessage(cause) })
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) return
        if (next) editor.reset(defaults)
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="h-11 px-5">
          <Copy aria-hidden="true" className="size-5" /> Clonar formulário
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Clonar formulário</DialogTitle>
          <DialogDescription>
            Crie um rascunho com a descrição e os campos deste formulário.
          </DialogDescription>
        </DialogHeader>
        <Form {...editor}>
          <form
            onSubmit={editor.handleSubmit(handleSubmit)}
            noValidate
            className="space-y-4"
          >
            <fieldset disabled={isSubmitting}>
              <FormMetadataFields />
            </fieldset>
            {errors.root?.message && (
              <p role="alert" className="text-destructive">
                {errors.root.message}
              </p>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  Cancelar
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Clonando…" : "Criar cópia"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
