import type { ReactNode } from "react"
import { Skeleton } from "@/shared/components/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/table"
import type { Transaction } from "../api/transactions"
import { formatAmount, formatDate } from "../format"
import { TransactionActions } from "./TransactionActions"
import { TypeLabel } from "./TypeLabel"

type FinancesTableProps = {
  items: Transaction[]
  pageSize: number
  isLoading: boolean
  feedback: ReactNode
  bethelNames: ReadonlyMap<number, string>
}

export function FinancesTable({
  items,
  bethelNames,
  pageSize,
  isLoading,
  feedback,
}: FinancesTableProps) {
  return (
    <Table aria-busy={isLoading} className="min-w-[800px] table-fixed">
      <TableHeader className="bg-muted">
        <TableRow className="hover:bg-muted">
          <TableHead className="h-11 w-[25%] pl-5 text-lg font-medium">
            Descrição
          </TableHead>
          <TableHead className="h-11 w-[17%] text-lg font-medium">
            Bethel
          </TableHead>
          <TableHead className="h-11 w-[18%] text-lg font-medium">
            Data
          </TableHead>
          <TableHead className="h-11 w-[12%] text-lg font-medium">
            Tipo
          </TableHead>
          <TableHead className="h-11 w-[14%] text-lg font-medium">
            Valor
          </TableHead>
          <TableHead className="h-11 w-[14%] pr-5 text-center text-lg font-medium">
            Ações
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          Array.from({ length: pageSize }, (_, index) => (
            <TableRow key={index} className="h-[69px] hover:bg-transparent">
              {["w-4/5", "w-3/4", "w-20", "w-16", "w-20", "w-16"].map(
                (width, column) => (
                  <TableCell
                    key={column}
                    className={column === 0 ? "pl-5" : undefined}
                  >
                    <Skeleton className={`h-5 max-w-full ${width}`} />
                  </TableCell>
                ),
              )}
            </TableRow>
          ))
        ) : feedback ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={6} className="whitespace-normal p-0">
              {feedback}
            </TableCell>
          </TableRow>
        ) : (
          items.map((transaction) => (
            <TableRow
              key={transaction.id}
              className="h-[69px] hover:bg-background/70"
            >
              <TableCell className="truncate pl-5 text-md font-semibold">
                {transaction.description}
              </TableCell>
              <TableCell className="text-md text-muted-foreground">
                {bethelNames.get(transaction.bethelId) ??
                  `Bethel #${transaction.bethelId}`}
              </TableCell>
              <TableCell className="text-md text-muted-foreground">
                {formatDate(transaction.transactionDate)}
              </TableCell>
              <TableCell>
                <TypeLabel type={transaction.type} />
              </TableCell>
              <TableCell className="pr-5 text-md font-semibold tabular-nums">
                {formatAmount(transaction.amount)}
              </TableCell>
              <TableCell className="pr-5">
                <TransactionActions transaction={transaction} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
