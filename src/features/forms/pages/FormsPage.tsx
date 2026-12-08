import { useState } from "react"
import { Plus, Search } from "lucide-react"
import { normalizeSearchText } from "@/lib/utils"
import { Input } from "@/shared/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/select"
import { PageIndicator } from "@/shared/components/ui/PageIndicator"
import { Pagination } from "@/shared/components/ui/Pagination"
import { Link } from "react-router"
import { Button } from "@/shared/components/button"
import { FormsList } from "../components/FormsList"
import { FormsTable } from "../components/FormsTable"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import { formStatuses, useForms, useFormsForFiltering } from "../api/queries"

const pageSize = 5

export function FormsPage({
  publishedOnly = false,
}: {
  publishedOnly?: boolean
}) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [page, setPage] = useState(1)

  const search = normalizeSearchText(query.trim())
  const filtering = Boolean(search) || status !== "all"
  const forms = useForms(pageSize, !filtering, publishedOnly)
  const catalog = useFormsForFiltering(filtering, publishedOnly)
  const result = filtering ? catalog : forms

  const filteredForms =
    catalog.data?.filter(
      (form) =>
        (status === "all" || form.status === status) &&
        (!search ||
          [form.name, form.description ?? ""].some((value) =>
            normalizeSearchText(value).includes(search),
          )),
    ) ?? []
  const totalItems = filtering ? filteredForms.length : forms.totalItems
  const totalPages = filtering
    ? Math.max(1, Math.ceil(totalItems / pageSize))
    : forms.totalPages
  const currentPage = filtering ? Math.min(page, totalPages) : forms.currentPage
  const offset = (currentPage - 1) * pageSize
  const visibleForms = filtering
    ? filteredForms.slice(offset, offset + pageSize)
    : forms.items

  function resetPagination() {
    setPage(1)
    forms.setPage(1)
  }

  return (
    <section aria-labelledby="forms-title" className="w-full max-w-[1280px]">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row">
        <div>
          <h1
            id="forms-title"
            className="font-display text-[20px] font-bold leading-tight tracking-[-0.02em]"
          >
            Formulários
          </h1>
          <p className="mt-1.5 text-lg text-muted-foreground">
            {publishedOnly
              ? "Consulte os formulários publicados e responda aos que estiverem em aberto."
              : "Crie e acompanhe os formulários dos bethéis em um só lugar."}
          </p>
        </div>
        {!publishedOnly && (
          <div className="flex w-full justify-end md:w-fit">
            <Button asChild className="h-auto px-4 py-3 text-md">
              <Link to="/formularios/novo">
                <Plus aria-hidden="true" /> Criar formulário
              </Link>
            </Button>
          </div>
        )}
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 md:mt-8">
        <div className="relative w-full md:max-w-96">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Buscar formulários por título ou descrição"
            className="h-11 bg-card pl-9 shadow-none"
            placeholder="Buscar formulário"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              resetPagination()
            }}
          />
        </div>
        {!publishedOnly && (
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value)
              resetPagination()
            }}
          >
            <SelectTrigger
              aria-label="Filtrar formulários por situação"
              className="h-11 w-full bg-card shadow-none md:w-[165px]"
            >
              <SelectValue className="text-md">
                <span className="text-muted-foreground">Situação:</span>{" "}
                {status === "all"
                  ? "Todos"
                  : formStatuses[status as keyof typeof formStatuses]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="border-0">
              <SelectItem value="all">Todos</SelectItem>
              {Object.entries(formStatuses).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="mt-5 overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        {result.isPending ? (
          <p role="status" className="p-5 text-muted-foreground">
            Carregando formulários…
          </p>
        ) : result.isError ? (
          <ErrorState
            title="Erro ao carregar formulários"
            description={
              result.error?.message ?? "Não foi possível carregar a listagem."
            }
            onRetry={() => void result.refetch()}
            isRetrying={result.isFetching}
          />
        ) : (
          <>
            <div className="hidden md:block">
              <FormsTable items={visibleForms} publishedOnly={publishedOnly} />
            </div>
            <div className="md:hidden">
              <FormsList items={visibleForms} publishedOnly={publishedOnly} />
            </div>
            <div className="flex min-h-[60px] items-center justify-between gap-3 border-t border-border px-5 text-md text-muted-foreground">
              <PageIndicator
                firstItem={visibleForms.length ? offset + 1 : 0}
                lastItem={
                  visibleForms.length ? offset + visibleForms.length : 0
                }
                totalItems={totalItems}
              />
              <Pagination
                ariaLabel="Paginação de formulários"
                currentPage={currentPage}
                totalPages={totalPages}
                setPage={filtering ? setPage : forms.setPage}
              />
            </div>
          </>
        )}
      </div>
    </section>
  )
}
