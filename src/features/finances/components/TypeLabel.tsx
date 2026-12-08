import type { TransactionType } from "../api/transactions"
import { transactionTypeNames } from "../format"

const LABEL_TYPE_MAP: Record<TransactionType, string> = {
  RECEITA: "bg-success-foreground text-success",
  DESPESA: "bg-destructive/10 text-destructive",
}

type TypeLabelProps = {
  type: TransactionType
}

export function TypeLabel({ type }: TypeLabelProps) {
  return (
    <span
      className={`w-fit rounded-full px-2.5 py-1 text-sm font-semibold ${LABEL_TYPE_MAP[type]}`}
    >
      {transactionTypeNames[type]}
    </span>
  )
}
