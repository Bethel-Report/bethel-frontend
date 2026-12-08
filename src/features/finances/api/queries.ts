import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ApiError } from "@/shared/api/client"
import { usePaginatedList } from "@/shared/hooks/use-paginated-list"
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  overviewPath,
  transactionsPath,
  updateTransaction,
  type Transaction,
  type TransactionFilters,
  type TransactionInput,
  type TransactionPage,
} from "./transactions"

const detailKey = (bethelId: number, id: number) =>
  ["transactions", "detail", bethelId, id] as const

export function useTransactions(
  scope: number | "overview",
  filters: TransactionFilters,
  pageSize: number,
  enabled: boolean,
) {
  const endpoint = scope === "overview" ? overviewPath : transactionsPath(scope)

  return usePaginatedList<Transaction, TransactionPage>(endpoint, {
    filters,
    pageSize,
    enabled: enabled && (scope === "overview" || scope > 0),
  })
}

export function useTransaction(bethelId: number, id: number) {
  return useQuery({
    queryKey: detailKey(bethelId, id),
    queryFn: ({ signal }) => getTransaction(bethelId, id, signal),
    enabled: bethelId > 0 && id > 0,
    retry: (count, error) =>
      count < 1 && !(error instanceof ApiError && error.status < 500),
  })
}

function useRefreshTransactions() {
  const queryClient = useQueryClient()

  return (bethelId: number) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: [overviewPath] }),
      queryClient.invalidateQueries({ queryKey: [transactionsPath(bethelId)] }),
    ])
}

export function useSaveTransaction(id?: number) {
  const queryClient = useQueryClient()
  const refresh = useRefreshTransactions()

  return useMutation({
    mutationFn: ({
      bethelId,
      input,
    }: {
      bethelId: number
      input: TransactionInput
    }) =>
      id === undefined
        ? createTransaction(bethelId, input)
        : updateTransaction(bethelId, id, input),
    onSuccess: async (transaction) => {
      const key = detailKey(transaction.bethelId, transaction.id)
      await queryClient.cancelQueries({ queryKey: key })
      queryClient.setQueryData(key, transaction)
      await refresh(transaction.bethelId)
    },
  })
}

export function useDeleteTransaction(bethelId: number, id: number) {
  const queryClient = useQueryClient()
  const refresh = useRefreshTransactions()

  return useMutation({
    mutationFn: () => deleteTransaction(bethelId, id),
    onSuccess: async () => {
      queryClient.removeQueries({
        queryKey: detailKey(bethelId, id),
        exact: true,
      })
      await refresh(bethelId)
    },
  })
}
