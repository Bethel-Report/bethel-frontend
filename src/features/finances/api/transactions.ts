import { bethelsPath } from "@/features/bethels/api/bethels"
import { apiRequest } from "@/shared/api/client"
import type { PageResponse } from "@/shared/hooks/use-paginated-list"

export type TransactionType = "RECEITA" | "DESPESA"

export type TransactionInput = {
  type: TransactionType
  amount: number
  transactionDate: string
  description: string
}

export type Transaction = TransactionInput & {
  id: number
  bethelId: number
  userId: number
  createdAt: string
  updatedAt: string
}

export type TransactionFilters = {
  type?: TransactionType
  startDate?: string
  endDate?: string
}

export type TransactionPage = PageResponse<Transaction> & {
  totalIncome: number
  totalExpenses: number
}

export const overviewPath = "/api/transactions/overview"

export function transactionsPath(bethelId: number) {
  return `${bethelsPath}/${bethelId}/transactions`
}

function transactionPath(bethelId: number, id: number) {
  return `${transactionsPath(bethelId)}/${id}`
}

export function getTransaction(
  bethelId: number,
  id: number,
  signal?: AbortSignal,
) {
  return apiRequest<Transaction>(transactionPath(bethelId, id), { signal })
}

export function createTransaction(bethelId: number, input: TransactionInput) {
  return apiRequest<Transaction>(transactionsPath(bethelId), {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateTransaction(
  bethelId: number,
  id: number,
  input: TransactionInput,
) {
  return apiRequest<Transaction>(transactionPath(bethelId, id), {
    method: "PUT",
    body: JSON.stringify(input),
  })
}

export function deleteTransaction(bethelId: number, id: number) {
  return apiRequest<void>(transactionPath(bethelId, id), { method: "DELETE" })
}
