import { useState, type FormEvent } from "react"
import { CalendarDays, ClipboardList } from "lucide-react"
import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { Button } from "@/shared/components/button"
import { Card, CardContent, CardHeader } from "@/shared/components/card"
import { Input } from "@/shared/components/input"
import { Label } from "@/shared/components/label"
import { Textarea } from "@/shared/components/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/select"
import { Separator } from "@/shared/components/separator"
import { Skeleton } from "@/shared/components/skeleton"
import { Back } from "@/shared/components/ui/Back"
import { StatusBadge } from "@/shared/components/ui/StatusBadge"
import { reportStatuses } from "../report-model"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import {
  usePublishedForm,
  type PublishedFormDetails,
} from "../api/published-forms"
import type { FormFieldDetails } from "../api/queries"
import {
  useBethelReport,
  useSaveBethelReport,
  type FormReport,
} from "../api/reports"
import { formatFormDate } from "../data"
import { formErrorMessage, groupFormFields, parseFormId } from "../form-model"

export function AnswerFormPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const permission = profile?.permission
  const scope =
    profile &&
    permission?.role === "CONSELHO_DE_BETHEL" &&
    permission.bethelId != null
      ? { userId: profile.id, bethelId: permission.bethelId }
      : null
  const id = parseFormId(useParams().id)
  const published = usePublishedForm(scope ? id : undefined)

  return (
    <section className="w-full max-w-[1280px]">
      <Back onBack={() => navigate("/formularios")} />
      {!scope || id === undefined ? (
        <ErrorState
          title="Formulário indisponível"
          description="Não foi possível acessar este formulário."
        />
      ) : published.isPending ? (
        <div role="status">
          <span className="sr-only">Carregando formulário…</span>
          <Skeleton className="h-80 w-full" />
        </div>
      ) : published.isError ? (
        <ErrorState
          title="Não foi possível carregar o formulário"
          description={published.error.message}
          onRetry={() => void published.refetch()}
          isRetrying={published.isFetching}
        />
      ) : (
        <PublishedFormResponse
          key={`${scope.userId}-${scope.bethelId}-${id}`}
          detail={published.data}
          scope={scope}
        />
      )}
    </section>
  )
}

type BethelScope = Parameters<typeof useBethelReport>[0]

function PublishedFormResponse({
  detail,
  scope,
}: {
  detail: PublishedFormDetails
  scope: BethelScope
}) {
  const { form } = detail
  const report = useBethelReport(scope, form.id)

  return (
    <div className="space-y-5 sm:space-y-6">
      <PublishedFormSummary form={form} />
      {report.isPending ? (
        <div role="status">
          <span className="sr-only">Carregando rascunho…</span>
          <Skeleton className="h-80 w-full" />
        </div>
      ) : report.isError && !report.data ? (
        <ErrorState
          title="Não foi possível consultar a resposta do Bethel"
          description={report.error.message}
          onRetry={() => void report.refetch()}
          isRetrying={report.isFetching}
        />
      ) : (
        <AnswerEditor
          detail={detail}
          report={report.data ?? null}
          scope={scope}
        />
      )}
    </div>
  )
}

function PublishedFormSummary({
  form,
}: {
  form: PublishedFormDetails["form"]
}) {
  return (
    <section aria-labelledby="published-form-title">
      <Card className="overflow-hidden rounded-lg border-border shadow-sm">
        <CardHeader className="flex gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary sm:size-14">
              <ClipboardList aria-hidden="true" className="size-6" />
            </div>
            <div className="min-w-0 break-words">
              <h1
                id="published-form-title"
                className="font-display text-2xl font-bold leading-tight tracking-[-0.02em]"
              >
                {form.name}
              </h1>
              {form.description && (
                <p className="mt-1 whitespace-pre-wrap text-md text-muted-foreground">
                  {form.description}
                </p>
              )}
            </div>
          </div>
          <StatusBadge status="Publicado" />
        </CardHeader>
        <Separator />
        <CardContent className="p-4 sm:p-6">
          <dl className="grid gap-5 sm:grid-cols-2">
            {(
              [
                ["Data de abertura", form.openingDate],
                ["Data de encerramento", form.closingDate],
              ] as const
            ).map(([label, date]) => (
              <div key={label} className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <CalendarDays aria-hidden="true" className="size-5" />
                </div>
                <div>
                  <dt className="text-md text-muted-foreground">{label}</dt>
                  <dd className="font-display text-lg font-bold">
                    {date ? (
                      <time dateTime={date}>{formatFormDate(date)}</time>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </section>
  )
}

function AnswerEditor({
  detail,
  report,
  scope,
}: {
  detail: PublishedFormDetails
  report: FormReport | null
  scope: BethelScope
}) {
  const { form, fields } = detail
  const save = useSaveBethelReport(scope, form.id)
  const [changes, setChanges] = useState<Record<number, string>>({})
  const [error, setError] = useState("")
  const [invalidField, setInvalidField] = useState<number>()
  const submitted = report?.status === "SUBMITTED"
  const canEdit = form.openForResponses && !submitted
  const saved = new Map(
    report?.answers.map(({ fieldId, value }) => [fieldId, value]),
  )
  const answers = fields.flatMap(({ id }) => {
    const change = changes[id]
    if (change === undefined) return []
    const value = change.trim() ? change : null
    return value === (saved.get(id) ?? null) ? [] : [{ fieldId: id, value }]
  })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canEdit || save.isPending) return
    setError("")
    setInvalidField(undefined)
    const submit =
      (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
      "send"
    if (!submit && !answers.length) return

    if (submit) {
      const missing = fields.find(
        ({ id, required }) =>
          required && !(changes[id] ?? saved.get(id))?.trim(),
      )
      if (missing) {
        setInvalidField(missing.id)
        document.getElementById(`answer-${missing.id}`)?.focus()
        return
      }
    }

    try {
      await save.mutateAsync({ answers, submit })
      setChanges({})
      toast.success(submit ? "Respostas enviadas." : "Rascunho salvo.")
    } catch (cause) {
      setError(formErrorMessage(cause))
    }
  }

  const disabled = !canEdit || save.isPending

  return (
    <form onSubmit={handleSubmit} aria-labelledby="answer-form-title">
      <Card className="w-full rounded-lg border-border shadow-sm">
        <CardHeader className="flex gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <h2 id="answer-form-title" className="font-display text-lg font-bold">
            Preenchimento do formulário
          </h2>
          {report && <StatusBadge status={reportStatuses[report.status]} />}
        </CardHeader>
        <Separator />
        <CardContent className="space-y-5 p-4 sm:p-6">
          {!submitted && !form.openForResponses && (
            <p className="text-md text-muted-foreground">
              O formulário está fora do período de preenchimento.
            </p>
          )}
          <fieldset disabled={disabled} className="min-w-0 space-y-6">
            {groupFormFields(fields).map(({ name, fields: sectionFields }) => (
              <div
                key={sectionFields[0].id}
                className="space-y-4 border-b border-border pb-6 last:border-0 last:pb-0"
              >
                {name && (
                  <h3 className="break-words font-display text-lg font-bold">
                    {name}
                  </h3>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  {sectionFields.map((field) => {
                    const id = `answer-${field.id}`
                    const savedValue = saved.get(field.id) ?? ""
                    const value =
                      changes[field.id] ??
                      (field.type === "BOOLEAN"
                        ? savedValue.toLowerCase()
                        : savedValue)
                    const invalid = invalidField === field.id
                    return (
                      <div
                        className={
                          field.type === "TEXT"
                            ? "min-w-0 space-y-2 sm:col-span-2"
                            : "min-w-0 space-y-2"
                        }
                        key={field.id}
                      >
                        <Label
                          id={`${id}-label`}
                          htmlFor={id}
                          className={
                            invalid
                              ? "break-words text-md leading-normal text-destructive"
                              : "break-words text-md leading-normal"
                          }
                        >
                          {field.label}
                          {field.required && (
                            <>
                              {" "}
                              <span
                                aria-hidden="true"
                                className="text-destructive"
                              >
                                *
                              </span>
                            </>
                          )}
                        </Label>
                        <AnswerInput
                          id={id}
                          field={field}
                          value={value}
                          disabled={disabled}
                          invalid={invalid}
                          onChange={(value) => {
                            if (invalid) setInvalidField(undefined)
                            setChanges((current) => ({
                              ...current,
                              [field.id]: value,
                            }))
                          }}
                        />
                        {invalid && (
                          <p
                            id={`${id}-message`}
                            role="alert"
                            className="mt-2 text-[0.8rem] font-medium text-destructive"
                          >
                            Preencha o campo obrigatório.
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </fieldset>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
        </CardContent>
        {canEdit && (
          <>
            <Separator />
            <div className="flex flex-col-reverse justify-end gap-2 p-4 sm:flex-row sm:gap-4 sm:p-6">
              <Button
                type="submit"
                variant="outline"
                className="h-11 px-5"
                disabled={save.isPending || !answers.length}
              >
                Salvar rascunho
              </Button>
              <Button
                type="submit"
                value="send"
                className="h-11 px-5"
                disabled={save.isPending}
              >
                {save.isPending ? "Aguarde…" : "Enviar respostas"}
              </Button>
            </div>
          </>
        )}
      </Card>
    </form>
  )
}

function AnswerInput({
  id,
  field,
  value,
  disabled,
  invalid,
  onChange,
}: {
  id: string
  field: FormFieldDetails
  value: string
  disabled: boolean
  invalid: boolean
  onChange: (value: string) => void
}) {
  const props = {
    id,
    "aria-required": field.required,
    "aria-invalid": invalid,
    "aria-describedby": invalid ? `${id}-message` : undefined,
  }

  if (field.type === "TEXT") {
    return (
      <Textarea
        {...props}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-24 bg-card shadow-none"
      />
    )
  }
  if (field.type === "BOOLEAN" || field.type === "SELECT") {
    const options =
      field.type === "BOOLEAN"
        ? [
            { value: "true", label: "Sim" },
            { value: "false", label: "Não" },
          ]
        : (field.options ?? []).map((option) => ({
            value: option,
            label: option,
          }))
    return (
      <Select
        disabled={disabled}
        value={value ? `answer:${value}` : ""}
        onValueChange={(next) =>
          onChange(next === "clear" ? "" : next.slice("answer:".length))
        }
      >
        <SelectTrigger
          {...props}
          aria-labelledby={`${id}-label`}
          className="h-11 bg-card shadow-none"
        >
          <SelectValue placeholder="Selecione uma opção" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="clear">Sem resposta</SelectItem>
          {options.map((option, index) => (
            <SelectItem key={index} value={`answer:${option.value}`}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  return (
    <Input
      {...props}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-11 bg-card shadow-none"
      type={field.type === "DATE" ? "date" : "number"}
      step={field.type === "NUMBER" ? "any" : undefined}
    />
  )
}
