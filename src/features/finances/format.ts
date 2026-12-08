import type { TransactionType } from "./api/transactions"

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
})
const calendarDate = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeZone: "UTC",
})

export const transactionTypeNames: Record<TransactionType, string> = {
  RECEITA: "Receita",
  DESPESA: "Despesa",
}

export function formatAmount(amount: number) {
  return currency.format(amount)
}

export function formatDate(value: string) {
  return calendarDate.format(new Date(value))
}
