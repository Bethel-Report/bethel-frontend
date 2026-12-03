import { ClipboardList } from "lucide-react"
import { useNavigate, useParams } from "react-router"
import { ApiError } from "@/shared/api/client"
import { Card, CardContent, CardHeader } from "@/shared/components/card"
import { Separator } from "@/shared/components/separator"
import { Skeleton } from "@/shared/components/skeleton"
import { Back } from "@/shared/components/ui/Back"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import { StatusBadge } from "@/shared/components/ui/StatusBadge"
import { useFormDetails, type FormFieldDetails } from "../api/queries"
import { useReportDetails, type ReportAnswer } from "../api/reports"
import { parseFormId } from "../form-model"
import {
  formatReportAnswer,
  formatReportDate,
  reportStatuses,
} from "../report-model"

export function ReportDetailsPage() {
  const { id, reportId } = useParams()
  const navigate = useNavigate()
  const formId = parseFormId(id)
  const responseId = parseFormId(reportId)
  const query = useReportDetails(formId === undefined ? undefined : responseId)
  const report = query.data
  const visible =
    report && report.formId === formId && report.status !== "DRAFT"
  const form = useFormDetails(visible ? formId : undefined)
  const notFound =
    formId === undefined ||
    responseId === undefined ||
    (report && !visible) ||
    (query.error instanceof ApiError && query.error.status === 404)

  return (
    <div className="w-full max-w-[1280px] space-y-5 sm:space-y-6">
      <Back
        onBack={() =>
          navigate(
            formId === undefined ? "/formularios" : `/formularios/${formId}`,
          )
        }
      />
      {notFound ? (
        <ErrorState
          title="Resposta não encontrada"
          description="Verifique se a resposta pertence a este formulário."
        />
      ) : query.isPending ? (
        <div role="status" className="space-y-5">
          <span className="sr-only">Carregando resposta…</span>
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : query.isError ? (
        <ErrorState
          title="Erro ao carregar resposta"
          description={query.error.message}
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      ) : (
        <>
          <section aria-labelledby="report-details-title">
            <Card className="overflow-hidden rounded-lg border-border shadow-sm">
              <CardHeader className="flex gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary sm:size-14">
                    <ClipboardList aria-hidden="true" className="size-6" />
                  </div>
                  <div className="min-w-0 break-words">
                    <h1
                      id="report-details-title"
                      className="font-display text-2xl font-bold leading-tight tracking-[-0.02em]"
                    >
                      {query.data.bethelName}
                    </h1>
                    <p className="mt-1 text-md text-muted-foreground">
                      {query.data.formName}
                    </p>
                  </div>
                </div>
                <StatusBadge status={reportStatuses[query.data.status]} />
              </CardHeader>
              <Separator />
              <CardContent className="p-4 sm:p-6">
                <dl>
                  <dt className="text-md text-muted-foreground">Enviado em</dt>
                  <dd className="mt-1 text-lg font-semibold">
                    {query.data.submittedAt ? (
                      <time dateTime={query.data.submittedAt}>
                        {formatReportDate(query.data.submittedAt)}
                      </time>
                    ) : (
                      "—"
                    )}
                  </dd>
                </dl>
              </CardContent>
            </Card>
          </section>

          <section aria-labelledby="report-answers-title">
            <Card className="overflow-hidden rounded-lg border-border shadow-sm">
              <CardHeader className="p-4 sm:p-6">
                <h2
                  id="report-answers-title"
                  className="font-display text-lg font-bold"
                >
                  Respostas do formulário
                </h2>
              </CardHeader>
              <Separator />
              <CardContent className="p-4 sm:p-6">
                {query.data.answers.length ? (
                  <ReportAnswers
                    answers={query.data.answers}
                    fields={form.data?.fields ?? []}
                  />
                ) : (
                  <p className="text-md text-muted-foreground">
                    Nenhuma resposta registrada.
                  </p>
                )}
              </CardContent>
            </Card>
          </section>
        </>
      )}
    </div>
  )
}

type AnswerListProps = {
  answers: ReportAnswer[]
  fields: FormFieldDetails[]
}

function ReportAnswers({ answers, fields }: AnswerListProps) {
  const order = new Map(
    fields.map(({ id, displayOrder }) => [id, displayOrder]),
  )
  const ordered = [...answers].sort(
    (a, b) =>
      (order.get(a.fieldId) ?? Number.MAX_SAFE_INTEGER) -
      (order.get(b.fieldId) ?? Number.MAX_SAFE_INTEGER),
  )

  return (
    <dl className="divide-y divide-border">
      {ordered.map((answer) => (
        <div key={answer.id} className="py-4 first:pt-0 last:pb-0">
          <dt className="break-words text-md text-muted-foreground">
            {answer.fieldLabel}
          </dt>
          <dd className="mt-1 whitespace-pre-wrap break-words text-lg font-semibold">
            {formatReportAnswer(answer)}
          </dd>
        </div>
      ))}
    </dl>
  )
}
