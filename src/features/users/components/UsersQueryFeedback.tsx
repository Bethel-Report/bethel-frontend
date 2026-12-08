import { EmptyState } from "@/shared/components/ui/EmptyState"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import type { UsersQuery } from "../api/queries"

export function UsersQueryFeedback({ query }: { query: UsersQuery }) {
  if (query.isError) {
    return (
      <ErrorState
        title="Não foi possível carregar os usuários."
        description={query.error?.message ?? "Tente novamente."}
        onRetry={() => void query.refetch()}
      />
    )
  }

  return (
    <EmptyState
      title="Nenhum usuário encontrado."
      description="Ajuste os filtros ou busque por outro e-mail."
    />
  )
}
