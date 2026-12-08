import { TriangleAlert } from "lucide-react"
import { Button } from "@/shared/components/button"

type ErrorStateProps = {
  title: string
  description: string
  onRetry?: () => void
  isRetrying?: boolean
}

export function ErrorState({
  title,
  description,
  onRetry,
  isRetrying = false,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div role="alert" className="flex flex-col items-center">
        <TriangleAlert aria-hidden="true" className="size-8 text-destructive" />
        <h2 className="mt-3 text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-md text-muted-foreground">{description}</p>
      </div>
      {onRetry && (
        <Button
          type="button"
          className="mt-4"
          disabled={isRetrying}
          onClick={onRetry}
        >
          {isRetrying ? "Tentando novamente…" : "Tentar novamente"}
        </Button>
      )}
    </div>
  )
}
