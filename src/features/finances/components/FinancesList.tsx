import type { ReactNode } from "react"
import { Skeleton } from "@/shared/components/skeleton"
import {
  ResponsiveRowContainer,
  ResponsiveRowDataContainer,
  ResponsiveRowHighlight,
  ResponsiveRowHighlightDetail,
  ResponsiveRowList,
  ResponsiveRowSubtitle,
  ResponsiveRowTitle,
} from "@/shared/components/responsive-row"
import type { Transaction } from "../api/transactions"
import { TypeLabel } from "./TypeLabel"
import { TransactionActions } from "./TransactionActions"
import React from "react"
import { Banknote, Calendar } from "lucide-react"
import { formatAmount, formatDate } from "../format"

type FinancesListProps = {
  items: Transaction[]
  pageSize: number
  isLoading: boolean
  feedback: ReactNode
  bethelNames: ReadonlyMap<number, string>
}

export function FinancesList({
  items,
  bethelNames,
  pageSize,
  isLoading,
  feedback,
}: FinancesListProps) {
  if (isLoading) {
    return (
      <ResponsiveRowList aria-busy="true">
        {Array.from({ length: pageSize }, (_, index) => (
          <ResponsiveRowContainer
            key={index}
            className="border-b border-border pb-4 last:border-b-0 last:pb-0"
          >
            <Skeleton className="h-6 w-16" />
            <ResponsiveRowDataContainer className="gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-48" />
            </ResponsiveRowDataContainer>
            <Skeleton className="h-12 w-full" />
          </ResponsiveRowContainer>
        ))}
      </ResponsiveRowList>
    )
  }

  if (feedback) return feedback

  return (
    <ResponsiveRowList>
      {items.map((transaction) => (
        <React.Fragment key={transaction.id}>
          <ResponsiveRowContainer>
            <TypeLabel type={transaction.type} />
            <ResponsiveRowDataContainer>
              <ResponsiveRowTitle>
                {bethelNames.get(transaction.bethelId) ??
                  `Bethel #${transaction.bethelId}`}
              </ResponsiveRowTitle>
              <ResponsiveRowSubtitle>
                {transaction.description}
              </ResponsiveRowSubtitle>
            </ResponsiveRowDataContainer>
            <ResponsiveRowHighlight title="Data e Valor">
              <ResponsiveRowHighlightDetail className="flex-1">
                <Calendar className="w-4 h-4" />
                <p className="text-md">
                  {formatDate(transaction.transactionDate)}
                </p>
              </ResponsiveRowHighlightDetail>
              <ResponsiveRowHighlightDetail className="flex-1">
                <Banknote className="w-4 h-4" />
                <p className="text-md">{formatAmount(transaction.amount)}</p>
              </ResponsiveRowHighlightDetail>
            </ResponsiveRowHighlight>
            <TransactionActions transaction={transaction} showLabels />
          </ResponsiveRowContainer>
          <div className="w-full border-t-1 border-muted-foreground/10"></div>
        </React.Fragment>
      ))}
    </ResponsiveRowList>
  )
}
