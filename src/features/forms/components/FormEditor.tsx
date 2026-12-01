import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { ClipboardList, Plus } from "lucide-react"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { ApiError } from "@/shared/api/client"
import { formErrorMessage, toEditorSections } from "../form-model"
import { Button } from "@/shared/components/button"
import { Card, CardContent, CardHeader } from "@/shared/components/card"
import {
  useSaveForm,
  type CreateFormInput,
  type FormDetails,
} from "../api/queries"
import { SectionEditor } from "../hooks/components/SectionEditor"
import { apiFieldTypes, type Section } from "../hooks/model"
import { FormMetadataFields } from "./FormMetadataFields"
import { Form } from "@/shared/components/form"
import { Separator } from "@/shared/components/separator"
import { Back } from "@/shared/components/ui/Back"
import {
  formMetadataDefaults,
  formMetadataSchema,
  toFormMetadata,
  type FormMetadataValues,
} from "../schemas"
import { useFormStructure } from "../hooks/useFormStructure"

function readForm(
  values: FormMetadataValues,
  sections: Section[],
): CreateFormInput {
  const fields: CreateFormInput["fields"] = []
  for (const section of sections) {
    for (const field of section.fields) {
      const label = field.name.trim()
      const type = apiFieldTypes.find(
        ({ value }) => value === field.type,
      )?.apiType
      if (!label || !type)
        throw new Error("Informe o nome e o tipo de cada campo.")

      const options = field.options.map(({ value }) => value)
      if (
        type === "SELECT" &&
        (!options.length || options.some((option) => !option.trim()))
      ) {
        throw new Error(`Preencha as opções de resposta do campo “${label}”.`)
      }

      fields.push({
        label,
        type,
        required: field.required,
        section: section.name.trim() || null,
        displayOrder: fields.length + 1,
        options: options.length ? options : undefined,
        key: field.key?.trim() ? field.key : undefined,
        financial: field.financial,
        validationRules: field.validationRules?.trim()
          ? field.validationRules
          : undefined,
      })
    }
  }
  if (!fields.length) throw new Error("Adicione pelo menos um campo.")

  return {
    ...toFormMetadata(values),
    description: values.description || null,
    fields,
  }
}

export function FormEditor({ form }: { form?: FormDetails }) {
  const navigate = useNavigate()
  const save = useSaveForm(form?.id)
  const returnTo = form ? `/formularios/${form.id}` : "/formularios"
  const { sections, ...actions } = useFormStructure(
    form && toEditorSections(form.fields),
  )
  const editor = useForm<FormMetadataValues>({
    resolver: zodResolver(formMetadataSchema),
    defaultValues: formMetadataDefaults(form),
  })
  const { isSubmitting, errors } = editor.formState

  async function handleSubmit(values: FormMetadataValues) {
    editor.clearErrors()

    try {
      await save.mutateAsync(readForm(values, sections))
      toast.success(
        form ? "Formulário atualizado." : "Formulário criado como rascunho.",
      )
      navigate(returnTo, { replace: true })
    } catch (cause) {
      if (cause instanceof ApiError && cause.errors) {
        const names = Object.keys(
          formMetadataSchema.shape,
        ) as (keyof FormMetadataValues)[]
        const invalid = names.filter((name) => cause.errors?.[name])
        for (const name of invalid) {
          editor.setError(name, { message: cause.errors[name] })
        }
        if (
          invalid.length &&
          Object.keys(cause.errors).length === invalid.length
        )
          return
      }
      editor.setError("root", { message: formErrorMessage(cause) })
    }
  }

  return (
    <section
      aria-labelledby="form-editor-title"
      className="w-full max-w-[1280px]"
    >
      <Back onBack={() => navigate(returnTo)} />
      <Form {...editor}>
        <form onSubmit={editor.handleSubmit(handleSubmit)} noValidate>
          <Card className="w-full rounded-lg border-border shadow-sm">
            <CardHeader className="p-4 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <ClipboardList aria-hidden="true" className="size-5" />
                </div>
                <h1
                  id="form-editor-title"
                  className="font-display text-lg font-bold"
                >
                  {form ? "Editar formulário" : "Criar formulário"}
                </h1>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="p-4 sm:p-6">
              <fieldset disabled={isSubmitting}>
                <FormMetadataFields showDescription />
              </fieldset>
            </CardContent>
            <Separator />
            <CardContent className="space-y-4 p-4 sm:p-6">
              <h2 className="font-display text-lg font-bold">
                Estrutura do formulário
              </h2>
              <fieldset disabled={isSubmitting} className="min-w-0 space-y-4">
                {sections.map((section, index) => (
                  <SectionEditor
                    key={section.id}
                    section={section}
                    sectionIndex={index}
                    sectionCount={sections.length}
                    actions={actions}
                  />
                ))}
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 px-5"
                  onClick={actions.addSection}
                >
                  <Plus aria-hidden="true" /> Adicionar seção
                </Button>
              </fieldset>
              {errors.root?.message && (
                <p role="alert" className="text-destructive">
                  {errors.root.message}
                </p>
              )}
            </CardContent>
            <Separator />
            <div className="flex flex-col-reverse justify-end gap-2 p-4 sm:flex-row sm:gap-4 sm:p-6">
              <Button asChild variant="outline" className="h-11 px-5">
                <Link to={returnTo}>Cancelar</Link>
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 px-5"
              >
                {isSubmitting ? "Salvando…" : "Salvar rascunho"}
              </Button>
            </div>
          </Card>
        </form>
      </Form>
    </section>
  )
}
