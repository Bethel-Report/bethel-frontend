import { Eye } from "lucide-react"
import { Button } from "@/shared/components/button"
import { Link } from "react-router"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/table"
import { StatusBadge } from "@/shared/components/ui/StatusBadge"
import { Skeleton } from "@/shared/components/skeleton"
import type { UsersQuery } from "../api/queries"
import { UsersQueryFeedback } from "./UsersQueryFeedback"
import { UserAvatar } from "./UserAvatar"

type UsersTableProps = {
  query: UsersQuery
  pageSize: number
}

export function UsersTable({ query, pageSize }: UsersTableProps) {
  return (
    <Table aria-busy={query.isFetching} className="min-w-[560px] table-fixed">
      <TableHeader className="bg-muted">
        <TableRow className="hover:bg-muted">
          <TableHead className="h-11 w-[64%] pl-5 text-lg font-medium">
            Usuário
          </TableHead>
          <TableHead className="h-11 w-[18%] text-lg font-medium">
            Situação
          </TableHead>
          <TableHead className="h-11 w-[18%] text-lg font-medium pr-5">
            Ações
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {query.isFetching ? (
          Array.from({ length: pageSize }, (_, index) => (
            <TableRow key={index} className="h-[69px] hover:bg-transparent">
              <TableCell className="pl-5">
                <Skeleton className="h-10 w-[200px]" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-10 w-16" />
              </TableCell>
              <TableCell className="pr-5">
                <Skeleton className="h-10 w-10" />
              </TableCell>
            </TableRow>
          ))
        ) : query.isError || query.items.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={3} className="whitespace-normal p-0">
              <UsersQueryFeedback query={query} />
            </TableCell>
          </TableRow>
        ) : (
          query.items.map((user) => (
            <TableRow key={user.id} className="h-[69px] hover:bg-background/70">
              <TableCell className="pl-5">
                <div className="flex min-w-0 items-center gap-3">
                  <UserAvatar name={user.name} />
                  <div className="min-w-0 leading-tight">
                    <div className="truncate text-md font-semibold">
                      {user.name}
                    </div>
                    <div className="mt-0.5 truncate text-md text-muted-foreground">
                      {user.email}
                    </div>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <StatusBadge status={user.active ? "Ativo" : "Inativo"} />
              </TableCell>
              <TableCell className="pr-5">
                <div className="flex items-center justify-center gap-1">
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="border border-muted-foreground/10"
                  >
                    <Link
                      to={`/membros/${user.id}`}
                      aria-label={`Visualizar ${user.name}`}
                      title={`Visualizar ${user.name}`}
                    >
                      <Eye aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
