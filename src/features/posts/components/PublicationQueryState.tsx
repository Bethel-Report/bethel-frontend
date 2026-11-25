import { ApiError } from "@/shared/api/client"
import { Skeleton } from "@/shared/components/skeleton"
import { ErrorState } from "@/shared/components/ui/ErrorState"

type PublicationQueryStateProps = {
  title: string
  error: Error | null
  isPending: boolean
  isFetching: boolean
  refetch: () => unknown
}

export function PublicationQueryState({
  title,
  error,
  isPending,
  isFetching,
  refetch,
}: PublicationQueryStateProps) {
  if (isPending) return <Skeleton className="h-40 w-full" />

  const status = error instanceof ApiError ? error.status : undefined
  return (
    <ErrorState
      title={title}
      description={error?.message ?? "Tente novamente."}
      isRetrying={isFetching}
      onRetry={
        status === 401 || status === 403 || status === 404
          ? undefined
          : () => void refetch()
      }
    />
  )
}
