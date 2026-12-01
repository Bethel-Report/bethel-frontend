import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/table"
import { StatusBadge } from "@/shared/components/ui/StatusBadge"
import { formatFormDate } from "../data"
import { formStatuses, type FormListItem } from "../api/queries"
import { FormListAction } from "./FormListAction"

type FormsTableProps = {
  items: FormListItem[]
  publishedOnly: boolean
}

export function FormsTable({ items, publishedOnly }: FormsTableProps) {
  return (
    <Table className="min-w-[720px] table-fixed">
      <TableHeader className="bg-muted">
        <TableRow className="hover:bg-muted">
          <TableHead
            className={
              publishedOnly
                ? "h-11 w-[61%] pl-5 text-lg font-medium"
                : "h-11 w-[47%] pl-5 text-lg font-medium"
            }
          >
            Formulário
          </TableHead>
          <TableHead className="h-11 w-[14%] text-lg font-medium">
            Aberto em
          </TableHead>
          <TableHead className="h-11 w-[14%] text-lg font-medium">
            Finaliza em
          </TableHead>
          {!publishedOnly && (
            <TableHead className="h-11 w-[14%] text-lg font-medium">
              Situação
            </TableHead>
          )}
          <TableHead className="h-11 w-[11%] pr-5 text-center text-lg font-medium">
            Ações
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((form) => (
          <TableRow key={form.id} className="h-[69px] hover:bg-background/70">
            <TableCell className="pl-5">
              <div className="truncate text-md font-semibold">{form.name}</div>
              <div className="mt-0.5 truncate text-md text-muted-foreground">
                {form.description}
              </div>
            </TableCell>
            <TableCell className="text-md text-muted-foreground">
              {form.openingDate ? formatFormDate(form.openingDate) : "—"}
            </TableCell>
            <TableCell className="text-md text-muted-foreground">
              {form.closingDate ? formatFormDate(form.closingDate) : "—"}
            </TableCell>
            {!publishedOnly && (
              <TableCell>
                <StatusBadge status={formStatuses[form.status]} />
              </TableCell>
            )}
            <TableCell className="pr-5 text-center">
              <FormListAction form={form} publishedOnly={publishedOnly} />
            </TableCell>
          </TableRow>
        ))}
        {items.length === 0 && (
          <TableRow>
            <TableCell
              colSpan={publishedOnly ? 4 : 5}
              className="h-32 text-center text-md text-muted-foreground"
            >
              Nenhum formulário encontrado.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
