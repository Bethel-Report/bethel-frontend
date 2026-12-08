import { CalendarDays, ClipboardList } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/button"
import { Card, CardContent, CardHeader } from "@/shared/components/card"
import { Separator } from "@/shared/components/separator"
import { Back } from "@/shared/components/ui/Back"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import { StatusBadge } from "@/shared/components/ui/StatusBadge"
import { formStatuses, useFormDetails } from "../api/queries"
import { formatFormDate } from "../data"
import { FormActions } from "../components/FormActions"
import { parseFormId } from "../form-model"
import { FormResponses } from "../components/FormResponses"

function formatDate(value: string | null) {
  return value ? formatFormDate(value.split("T")[0]) : "—"
}

export function FormDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const formId = parseFormId(id)
  const query = useFormDetails(formId)

  if (
    formId === undefined ||
    (query.error instanceof ApiError && query.error.status === 404)
  ) {
    return (
      <section className="w-full max-w-[1280px]">
        <Card className="rounded-lg border-border p-6 shadow-sm">
          <h1 className="font-display text-lg font-bold">
            Formulário não encontrado
          </h1>
          <p className="mt-2 text-md text-muted-foreground">
            Não encontramos um formulário com este identificador.
          </p>
          <Button asChild variant="outline" className="mt-5 h-11 px-5">
            <Link to="/formularios">Voltar para formulários</Link>
          </Button>
        </Card>
      </section>
    )
  }

  const form = query.data

  return (
    <div className="w-full max-w-[1280px] space-y-5 sm:space-y-6">
      <Back onBack={() => navigate("/formularios")} />
      {query.isPending ? (
        <p role="status" className="text-muted-foreground">
          Carregando formulário…
        </p>
      ) : query.isError ? (
        <ErrorState
          title="Erro ao carregar formulário"
          description={query.error.message}
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      ) : (
        form && (
          <>
            <section aria-labelledby="form-details-title">
              <Card className="overflow-hidden rounded-lg border-border shadow-sm">
                <CardHeader className="flex gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary sm:size-14">
                      <ClipboardList aria-hidden="true" className="size-6" />
                    </div>
                    <div className="min-w-0 break-words">
                      <h1
                        id="form-details-title"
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
                  <StatusBadge status={formStatuses[form.status]} />
                </CardHeader>

                <Separator />
                <CardContent className="p-4 sm:p-6">
                  <dl className="grid gap-5 sm:grid-cols-2">
                    {[
                      ["Data de abertura", formatDate(form.openingDate)],
                      ["Data de encerramento", formatDate(form.closingDate)],
                    ].map(([label, value]) => (
                      <div key={label} className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                          <CalendarDays aria-hidden="true" className="size-5" />
                        </div>
                        <div>
                          <dt className="text-md text-muted-foreground">
                            {label}
                          </dt>
                          <dd className="font-display text-lg font-bold">
                            {value}
                          </dd>
                        </div>
                      </div>
                    ))}
                  </dl>
                  <Separator className="my-6" />
                  <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      ["Identificador", `#${form.id}`],
                      ["Criado em", formatDate(form.createdAt)],
                      ["Atualizado em", formatDate(form.updatedAt)],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-md text-muted-foreground">
                          {label}
                        </dt>
                        <dd className="mt-1 text-lg font-semibold">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
                <Separator />
                <FormActions key={form.id} form={form} />
              </Card>
            </section>

            <FormResponses key={form.id} formId={form.id} />
          </>
        )
      )}
    </div>
  )
}
