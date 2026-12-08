import { Eye } from "lucide-react"
import type { UsersQuery } from "../api/queries"
import { Skeleton } from "@/shared/components/skeleton"
import { UsersQueryFeedback } from "./UsersQueryFeedback"
import { StatusBadge } from "@/shared/components/ui/StatusBadge"
import { Button } from "@/shared/components/button"
import React from "react"
import { Link } from "react-router"
import {
  ResponsiveRowContainer,
  ResponsiveRowDataContainer,
  ResponsiveRowList,
  ResponsiveRowSubtitle,
  ResponsiveRowTitle,
} from "@/shared/components/responsive-row"

type UsersListProps = {
  query: UsersQuery
  pageSize: number
}

export function UsersList({ query, pageSize }: UsersListProps) {
  if (query.isFetching) {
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

  if (query.isError || query.items.length === 0) {
    return <UsersQueryFeedback query={query} />
  }

  return (
    <ResponsiveRowList>
      {query.items.map((user) => (
        <React.Fragment key={user.id}>
          <ResponsiveRowContainer>
            <StatusBadge status={user.active ? "Ativo" : "Inativo"} />
            <ResponsiveRowDataContainer>
              <ResponsiveRowTitle>{user.name}</ResponsiveRowTitle>
              <ResponsiveRowSubtitle>{user.email}</ResponsiveRowSubtitle>
            </ResponsiveRowDataContainer>
            <Button
              asChild
              variant="ghost"
              className="h-12 bg-muted-foreground/5 text-lg border border-muted-foreground/10"
            >
              <Link
                to={`/membros/${user.id}`}
                aria-label={`Visualizar ${user.name}`}
                title={`Visualizar ${user.name}`}
              >
                <Eye className="w-4 h-4" />
                Visualizar
              </Link>
            </Button>
          </ResponsiveRowContainer>
          <div className="w-full border-t-1 border-muted-foreground/10"></div>
        </React.Fragment>
      ))}
    </ResponsiveRowList>
  )
}
