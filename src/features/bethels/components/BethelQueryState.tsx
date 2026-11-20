import type { ReactNode } from "react"
import { ApiError } from "@/shared/api/client"
import { Back } from "@/shared/components/ui/Back"
import { EmptyState } from "@/shared/components/ui/EmptyState"
import { ErrorState } from "@/shared/components/ui/ErrorState"

type BethelQueryStateProps = {
  id: number
  isPending: boolean
  loadingFallback: ReactNode
  isFetching: boolean
  error: Error | null
  retry: () => void
}

export function BethelQueryState({
  id,
  isPending,
  loadingFallback,
  isFetching,
  error,
  retry,
}: BethelQueryStateProps) {
  const status = error instanceof ApiError ? error.status : undefined
  const notFound = !Number.isSafeInteger(id) || id <= 0 || status === 404

  return (
    <section className="w-full max-w-[1280px] space-y-4">
      <Back />
      {notFound ? (
        <EmptyState
          title="Bethel não encontrado"
          description="Confira o endereço ou volte para selecionar outro Bethel."
        />
      ) : isPending ? (
        loadingFallback
      ) : (
        <ErrorState
          title={
            status === 403
              ? "Você não tem acesso a este Bethel."
              : "Não foi possível carregar o Bethel."
          }
          description={
            status === 403
              ? "Verifique suas permissões de acesso."
              : status === 401
                ? "Entre na sua conta para acessar o Bethel."
                : "Tente carregar o Bethel novamente."
          }
          onRetry={status === 401 || status === 403 ? undefined : retry}
          isRetrying={isFetching}
        />
      )}
    </section>
  )
}
