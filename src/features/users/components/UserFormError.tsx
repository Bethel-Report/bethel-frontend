import { ApiError } from "@/shared/api/client"

export function UserFormError({ error }: { error: Error | null }) {
  if (!error) return null

  return (
    <div role="alert" className="space-y-1 text-md text-destructive">
      <p>
        {error instanceof ApiError
          ? error.message
          : "Não foi possível concluir a solicitação. Tente novamente."}
      </p>
      {error instanceof ApiError && error.errors && (
        <ul className="list-disc pl-5">
          {Object.entries(error.errors).map(([field, message]) => (
            <li key={field}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
