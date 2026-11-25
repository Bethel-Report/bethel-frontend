import { useState } from "react"
import { useBethels } from "@/features/bethels/api/queries"
import { useUsers } from "@/features/users/api/queries"
import { Button } from "@/shared/components/button"
import { SearchableSelect } from "@/shared/components/searchable-select"
import { Pagination } from "@/shared/components/ui/Pagination"
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value"
import type { PublicationTarget } from "../api/publications"

type RecipientProps = {
  ids: number[]
  initialTargets?: PublicationTarget[]
  onChange: (ids: number[]) => void
}

type RecipientList = {
  items: PublicationTarget[]
  isPending: boolean
  isError: boolean
  refetch: () => unknown
  totalPages: number
  currentPage: number
  setPage: (page: number) => void
}

function RecipientPicker({
  ids,
  initialTargets = [],
  onChange,
  recipients,
  label,
  searchPlaceholder,
  onSearchChange,
  loading,
}: RecipientProps & {
  recipients: RecipientList
  label: string
  searchPlaceholder: string
  onSearchChange: (value: string) => void
  loading: boolean
}) {
  const [labels, setLabels] = useState<Record<number, string>>(() =>
    Object.fromEntries(initialTargets.map(({ id, name }) => [id, name])),
  )
  const options = recipients.items
    .filter(({ id }) => !ids.includes(id))
    .map(({ id, name }) => ({ value: String(id), label: name }))

  return (
    <div className="space-y-2">
      <SearchableSelect
        label={label}
        value=""
        options={options}
        placeholder={label}
        searchPlaceholder={searchPlaceholder}
        onSearchChange={onSearchChange}
        loading={loading || recipients.isPending}
        disabled={ids.length >= 500}
        onValueChange={(value) => {
          const id = Number(value)
          const recipient = recipients.items.find((item) => item.id === id)
          if (recipient) {
            setLabels((previous) => ({ ...previous, [id]: recipient.name }))
            onChange([...ids, id])
          }
        }}
        error={
          recipients.isError
            ? {
                message: "Não foi possível carregar os destinatários.",
                onRetry: () => void recipients.refetch(),
              }
            : undefined
        }
        footer={
          recipients.totalPages > 1 && (
            <Pagination
              ariaLabel="Paginação de destinatários"
              currentPage={recipients.currentPage}
              totalPages={recipients.totalPages}
              setPage={recipients.setPage}
            />
          )
        }
      />
      {ids.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {ids.map((id) => {
            const name =
              labels[id] ??
              recipients.items.find((item) => item.id === id)?.name ??
              `#${id}`
            return (
              <li key={id}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Remover ${name}`}
                  onClick={() =>
                    onChange(ids.filter((selected) => selected !== id))
                  }
                >
                  {name} ×
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function PublicationBethelRecipients(props: RecipientProps) {
  const [search, setSearch] = useState("")
  const name = useDebouncedValue(search.trim())
  const recipients = useBethels({ active: true, name: name || undefined }, 20)

  return (
    <RecipientPicker
      {...props}
      recipients={recipients}
      label="Selecionar bethéis"
      searchPlaceholder="Buscar Bethel por nome"
      onSearchChange={setSearch}
      loading={name !== search.trim()}
    />
  )
}

export function PublicationUserRecipients({
  bethelId,
  ...props
}: RecipientProps & { bethelId: number | null }) {
  const [search, setSearch] = useState("")
  const email = useDebouncedValue(search.trim())
  const users = useUsers(
    {
      status: true,
      bethelId: bethelId ?? undefined,
      email: email || undefined,
    },
    20,
  )
  const recipients = {
    ...users,
    items: users.items.map(({ id, name, email }) => ({
      id,
      name: name ? `${name} (${email})` : email,
    })),
  }

  return (
    <RecipientPicker
      {...props}
      recipients={recipients}
      label="Selecionar usuários"
      searchPlaceholder="Buscar usuário por e-mail"
      onSearchChange={setSearch}
      loading={email !== search.trim()}
    />
  )
}
