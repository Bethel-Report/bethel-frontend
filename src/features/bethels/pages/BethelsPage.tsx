import { useState } from "react"
import { Plus, Search } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/shared/components/button"
import { Input } from "@/shared/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/select"
import { BethelCard } from "../components/BethelCard"
import { useBethels } from "../api/queries"
import { EmptyState } from "@/shared/components/ui/EmptyState"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import { PageIndicator } from "@/shared/components/ui/PageIndicator"
import { Pagination } from "@/shared/components/ui/Pagination"
import { Skeleton } from "@/shared/components/skeleton"
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value"

const pageSize = 6

export function BethelsPage() {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")

  const searchName = useDebouncedValue(query.trim())
  const bethels = useBethels(
    {
      name: searchName || undefined,
      active: status === "all" ? undefined : status === "Ativo",
    },
    pageSize,
  )

  return (
    <section aria-labelledby="bethels-title" className="w-full max-w-[1280px]">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row">
        <div>
          <h1
            id="bethels-title"
            className="font-display text-[20px] font-bold leading-tight tracking-[-0.02em]"
          >
            Bethéis
          </h1>
          <p className="mt-1.5 text-lg text-muted-foreground">
            Conheça as unidades e acompanhe suas atividades em um só lugar.
          </p>
        </div>
        <div className="flex w-full justify-end md:w-fit">
          <Button asChild className="h-auto px-4 py-3 text-md">
            <Link to="/betheis/novo">
              <Plus aria-hidden="true" />
              Criar Bethel
            </Link>
          </Button>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 md:mt-8">
        <div className="relative w-full md:max-w-96">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Buscar bethéis por nome"
            className="h-11 bg-card pl-9 shadow-none"
            placeholder="Buscar bethel"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger
            aria-label="Filtrar bethéis por situação"
            className="h-11 w-full bg-card shadow-none md:w-[165px]"
          >
            <SelectValue>
              <span className="text-muted-foreground">Situação:</span>{" "}
              {status === "all" ? "Todos" : status}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="border-0">
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="Ativo">Ativo</SelectItem>
            <SelectItem value="Inativo">Inativo</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {bethels.isFetching ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="w-full h-[270px]" />
          <Skeleton className="w-full h-[270px]" />
          <Skeleton className="w-full h-[270px]" />
          <Skeleton className="w-full h-[270px]" />
          <Skeleton className="w-full h-[270px]" />
          <Skeleton className="w-full h-[270px]" />
        </div>
      ) : bethels.isError ? (
        <div className="mt-5">
          <ErrorState
            title="Não foi possível carregar os bethéis."
            description="Tente carregar a listagem novamente."
            onRetry={() => void bethels.refetch()}
            isRetrying={bethels.isFetching}
          />
        </div>
      ) : bethels.items.length > 0 ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {bethels.items.map((bethel) => (
            <BethelCard key={bethel.id} bethel={bethel} />
          ))}
        </div>
      ) : (
        <div className="mt-5">
          <EmptyState
            title="Nenhum Bethel encontrado."
            description={
              status !== "all"
                ? "Selecione outra situação ou ajuste a busca."
                : searchName
                  ? "Confira o nome digitado ou busque por outro termo."
                  : "Os bethéis cadastrados aparecerão aqui."
            }
          />
        </div>
      )}

      {bethels.isSuccess && !bethels.isFetching && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-md text-muted-foreground">
          <PageIndicator
            firstItem={bethels.firstItem}
            lastItem={bethels.lastItem}
            totalItems={bethels.totalItems}
          />
          <Pagination
            ariaLabel="Paginação de bethéis"
            currentPage={bethels.currentPage}
            totalPages={bethels.totalPages}
            setPage={bethels.setPage}
          />
        </div>
      )}
    </section>
  )
}
