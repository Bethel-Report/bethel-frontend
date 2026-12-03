import { useState } from "react"
import { ArrowDownRight, ArrowUpRight, Wallet } from "lucide-react"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { useBethelNames } from "@/features/bethels/api/queries"
import { BethelPicker } from "@/features/bethels/components/BethelPicker"
import { Skeleton } from "@/shared/components/skeleton"
import { EmptyState } from "@/shared/components/ui/EmptyState"
import { ErrorState } from "@/shared/components/ui/ErrorState"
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
import { TransactionDialog } from "../components/TransactionDialog"
import { SummaryCard } from "../components/SummaryCard"
import { FinancesList } from "../components/FinancesList"
import { FinancesTable } from "../components/FinancesTable"
import { useTransactions } from "../api/queries"
import type { TransactionType } from "../api/transactions"
import { transactionTypeNames } from "../format"

const pageSize = 5

export function FinancesPage() {
  const { profile } = useAuth()
  const permission = profile?.permission
  const isGrandCouncil = permission?.role === "GRANDE_CONSELHO"
  const [selectedBethel, setSelectedBethel] = useState("all")
  const [type, setType] = useState<TransactionType | "all">("all")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")

  const showOverview = isGrandCouncil && selectedBethel === "all"
  const bethelId = isGrandCouncil
    ? Number(selectedBethel === "all" ? 0 : selectedBethel)
    : (permission?.bethelId ?? 0)
  const invalidPeriod = Boolean(startDate && endDate && startDate > endDate)
  const filters = {
    type: type === "all" ? undefined : type,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  }
  const listing = useTransactions(
    showOverview ? "overview" : bethelId,
    filters,
    pageSize,
    !invalidPeriod,
  )
  const bethelNames = useBethelNames(
    isGrandCouncil
      ? listing.items.map((transaction) => transaction.bethelId)
      : [],
  )
  if (!isGrandCouncil && permission?.bethelName && bethelId > 0) {
    bethelNames.set(bethelId, permission.bethelName)
  }

  const income = listing.data?.totalIncome ?? 0
  const expenses = listing.data?.totalExpenses ?? 0
  const cards = [
    {
      label: "Total de receitas",
      value: income,
      color: "text-success",
      icon: ArrowUpRight,
      iconClassName: "bg-success-foreground text-success",
    },
    {
      label: "Total de despesas",
      value: expenses,
      color: "text-destructive",
      icon: ArrowDownRight,
      iconClassName: "bg-destructive/10 text-destructive",
    },
    {
      label: "Saldo",
      value: income - expenses,
      color: "text-foreground",
      icon: Wallet,
      iconClassName: "bg-secondary text-primary",
    },
  ]

  const unavailableBethel = !showOverview && bethelId === 0
  const isLoading = !unavailableBethel && listing.isFetching
  const feedback = unavailableBethel ? (
    <ErrorState
      title="Bethel indisponível."
      description="Seu perfil precisa estar vinculado a um Bethel para consultar movimentações."
    />
  ) : listing.isError ? (
    <ErrorState
      title="Não foi possível carregar as movimentações."
      description={
        listing.error?.message ?? "Tente carregar a listagem novamente."
      }
      onRetry={() => void listing.refetch()}
      isRetrying={listing.isFetching}
    />
  ) : (
    <EmptyState
      title="Nenhuma movimentação encontrada."
      description={
        type !== "all" || startDate || endDate
          ? "Ajuste os filtros para consultar outras movimentações."
          : "As movimentações cadastradas aparecerão aqui."
      }
    />
  )
  const listProps = {
    items: listing.items,
    bethelNames,
    pageSize,
    isLoading,
    feedback:
      unavailableBethel || listing.isError || listing.items.length === 0
        ? feedback
        : null,
  }

  return (
    <section aria-labelledby="finances-title" className="w-full max-w-[1280px]">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row">
        <div>
          <h1
            id="finances-title"
            className="font-display text-[20px] font-bold leading-tight tracking-[-0.02em]"
          >
            Finanças
          </h1>
          <p className="mt-1.5 text-lg text-muted-foreground">
            {isGrandCouncil
              ? "Acompanhe receitas, despesas e movimentações dos bethéis."
              : "Acompanhe receitas e despesas do seu Bethel."}
          </p>
        </div>
        <div className="flex w-full justify-end md:w-fit">
          {(isGrandCouncil || bethelId > 0) && (
            <TransactionDialog
              key={bethelId}
              bethelId={bethelId || undefined}
            />
          )}
        </div>
      </div>

      {!unavailableBethel && !invalidPeriod && listing.isPending && (
        <div
          className="mt-7 grid gap-4 sm:grid-cols-3"
          aria-label="Carregando totais"
        >
          {cards.map((card) => (
            <Skeleton key={card.label} className="h-[140px]" />
          ))}
        </div>
      )}
      {!unavailableBethel && !invalidPeriod && listing.data && (
        <div className="mt-7 grid gap-4 sm:grid-cols-3 md:mt-8">
          {cards.map((card) => (
            <SummaryCard key={card.label} {...card} />
          ))}
        </div>
      )}

      <div className="mt-7 flex flex-wrap items-end gap-3 md:mt-8">
        {isGrandCouncil && (
          <div className="w-full sm:w-56">
            <BethelPicker
              value={selectedBethel}
              onChange={setSelectedBethel}
              allowAll
            />
          </div>
        )}
        <Select
          value={type}
          onValueChange={(value: TransactionType | "all") => setType(value)}
        >
          <SelectTrigger
            aria-label="Filtrar por tipo"
            className="h-11 w-full bg-card shadow-none sm:w-[165px]"
          >
            <SelectValue>
              <span className="text-muted-foreground">Tipo:</span>{" "}
              {type === "all" ? "Todos" : transactionTypeNames[type]}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="RECEITA">Receita</SelectItem>
            <SelectItem value="DESPESA">Despesa</SelectItem>
          </SelectContent>
        </Select>
        <label className="grid flex-1 gap-1 text-md sm:flex-none">
          Data inicial
          <Input
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="h-11 bg-card shadow-none"
          />
        </label>
        <label className="grid flex-1 gap-1 text-md sm:flex-none">
          Data final
          <Input
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            className="h-11 bg-card shadow-none"
          />
        </label>
      </div>

      {invalidPeriod ? (
        <p role="alert" className="mt-5 text-md text-destructive">
          A data inicial deve ser anterior ou igual à data final.
        </p>
      ) : (
        <div className="mt-5 overflow-hidden rounded-lg border border-border bg-card shadow-sm">
          <div className="hidden md:block">
            <FinancesTable {...listProps} />
          </div>
          <div className="md:hidden">
            <FinancesList {...listProps} />
          </div>
          {listing.isSuccess && !isLoading && listing.items.length > 0 && (
            <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 border-t border-border px-5 text-md text-muted-foreground">
              <PageIndicator
                firstItem={listing.firstItem}
                lastItem={listing.lastItem}
                totalItems={listing.totalItems}
              />
              <Pagination
                ariaLabel="Paginação de movimentações"
                currentPage={listing.currentPage}
                totalPages={listing.totalPages}
                setPage={listing.setPage}
              />
            </div>
          )}
        </div>
      )}
    </section>
  )
}
