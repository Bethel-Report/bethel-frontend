import { useState } from "react"
import { CalendarDays, Eye } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/shared/components/button"
import { Card, CardContent } from "@/shared/components/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/table"
import {
  ResponsiveRowContainer,
  ResponsiveRowDataContainer,
  ResponsiveRowHighlight,
  ResponsiveRowHighlightDetail,
  ResponsiveRowList,
  ResponsiveRowTitle,
} from "@/shared/components/responsive-row"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import { PageIndicator } from "@/shared/components/ui/PageIndicator"
import { Pagination } from "@/shared/components/ui/Pagination"
import { useFormReports } from "../api/reports"
import { formatReportDate } from "../report-model"

const pageSize = 5
const emptyMessage = "Nenhum Bethel enviou respostas para este formulário."

export function FormResponses({ formId }: { formId: number }) {
  const reports = useFormReports(formId)
  const [page, setPage] = useState(1)
  const totalItems = reports.data?.length ?? 0
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const currentPage = Math.min(page, totalPages)
  const offset = (currentPage - 1) * pageSize
  const items = reports.data?.slice(offset, offset + pageSize) ?? []

  return (
    <section aria-labelledby="form-responses-title">
      <Card className="rounded-lg border-border shadow-sm">
        <CardContent className="p-4 sm:p-6">
          <h2
            id="form-responses-title"
            className="font-display text-lg font-bold"
          >
            Respostas dos bethéis
          </h2>

          {reports.isPending ? (
            <p role="status" className="mt-4 text-md text-muted-foreground">
              Carregando respostas…
            </p>
          ) : reports.isError ? (
            <ErrorState
              title="Erro ao carregar respostas"
              description={reports.error.message}
              onRetry={() => void reports.refetch()}
              isRetrying={reports.isFetching}
            />
          ) : (
            <div className="mt-4 overflow-hidden rounded-lg border border-border bg-card">
              <div className="hidden md:block">
                <Table
                  aria-labelledby="form-responses-title"
                  className="min-w-[460px]"
                >
                  <TableHeader className="bg-muted">
                    <TableRow className="hover:bg-muted">
                      <TableHead className="h-11 pl-5 text-lg font-medium">
                        Bethel
                      </TableHead>
                      <TableHead className="h-11 text-lg font-medium">
                        Enviado em
                      </TableHead>

                      <TableHead className="h-11 pr-5 text-center text-lg font-medium">
                        Ações
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((report) => (
                      <TableRow
                        key={report.id}
                        className="h-[69px] hover:bg-background/70"
                      >
                        <TableCell className="break-words pl-5 text-md font-semibold">
                          {report.bethelName}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-md text-muted-foreground">
                          {report.submittedAt ? (
                            <time dateTime={report.submittedAt}>
                              {formatReportDate(report.submittedAt)}
                            </time>
                          ) : (
                            "—"
                          )}
                        </TableCell>

                        <TableCell className="pr-5 text-center">
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="border border-muted-foreground/10"
                          >
                            <Link
                              to={`/formularios/${formId}/respostas/${report.id}`}
                              aria-label={`Ver respostas de ${report.bethelName}`}
                              title={`Ver respostas de ${report.bethelName}`}
                            >
                              <Eye aria-hidden="true" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {items.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={3}
                          className="h-32 text-center text-md text-muted-foreground"
                        >
                          {emptyMessage}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
              <div className="md:hidden">
                {items.length > 0 ? (
                  <ResponsiveRowList
                    role="list"
                    aria-label="Respostas dos bethéis"
                  >
                    {items.map((report) => (
                      <div
                        key={report.id}
                        role="listitem"
                        className="border-b border-muted-foreground/10 pb-4 last:border-b-0 last:pb-0"
                      >
                        <ResponsiveRowContainer>
                          <ResponsiveRowDataContainer>
                            <ResponsiveRowTitle className="break-words">
                              {report.bethelName}
                            </ResponsiveRowTitle>
                          </ResponsiveRowDataContainer>
                          <ResponsiveRowHighlight title="Enviado em">
                            <ResponsiveRowHighlightDetail>
                              <CalendarDays
                                aria-hidden="true"
                                className="size-4 shrink-0"
                              />
                              {report.submittedAt ? (
                                <time dateTime={report.submittedAt}>
                                  {formatReportDate(report.submittedAt)}
                                </time>
                              ) : (
                                "—"
                              )}
                            </ResponsiveRowHighlightDetail>
                          </ResponsiveRowHighlight>
                          <Button
                            asChild
                            variant="ghost"
                            className="h-12 border border-muted-foreground/10 bg-muted-foreground/5 text-lg"
                          >
                            <Link
                              to={`/formularios/${formId}/respostas/${report.id}`}
                              aria-label={`Ver respostas de ${report.bethelName}`}
                            >
                              <Eye aria-hidden="true" /> Ver respostas
                            </Link>
                          </Button>
                        </ResponsiveRowContainer>
                      </div>
                    ))}
                  </ResponsiveRowList>
                ) : (
                  <p className="py-8 text-center text-md text-muted-foreground">
                    {emptyMessage}
                  </p>
                )}
              </div>
              <div className="flex min-h-[60px] items-center justify-between gap-3 border-t border-border px-5 text-md text-muted-foreground">
                <PageIndicator
                  firstItem={totalItems ? offset + 1 : 0}
                  lastItem={offset + items.length}
                  totalItems={totalItems}
                />
                <Pagination
                  ariaLabel="Paginação de respostas"
                  currentPage={currentPage}
                  totalPages={totalPages}
                  setPage={setPage}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
