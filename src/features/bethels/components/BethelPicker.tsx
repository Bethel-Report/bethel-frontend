import { useState } from "react"
import { useBethel, useBethels } from "@/features/bethels/api/queries"
import { SearchableSelect } from "@/shared/components/searchable-select"
import { Pagination } from "@/shared/components/ui/Pagination"
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value"

type BethelPickerProps = {
  value: string
  onChange: (value: string) => void
  active?: boolean
  allowAll?: boolean
  disabled?: boolean
}

export function BethelPicker({
  value,
  onChange,
  active,
  allowAll,
  disabled,
}: BethelPickerProps) {
  const [search, setSearch] = useState("")
  const [selection, setSelection] = useState<{ value: string; label: string }>()
  const name = useDebouncedValue(search.trim())
  const bethels = useBethels({ name: name || undefined, active }, 20)
  const options = bethels.items.map((bethel) => ({
    value: String(bethel.id),
    label: bethel.name,
  }))
  const selectedLabel =
    options.find((option) => option.value === value)?.label ??
    (selection?.value === value ? selection.label : undefined)
  const selectedBethel = useBethel(
    !selectedLabel && value !== "all" ? Number(value) : 0,
  )

  return (
    <SearchableSelect
      label="Bethel"
      value={value}
      options={
        allowAll && !search.trim()
          ? [{ value: "all", label: "Todos" }, ...options]
          : options
      }
      onValueChange={(nextValue) => {
        setSelection(options.find((option) => option.value === nextValue))
        onChange(nextValue)
      }}
      selectedLabel={
        value === "all" ? "Todos" : (selectedLabel ?? selectedBethel.data?.name)
      }
      showLabel={allowAll}
      disabled={disabled}
      placeholder="Selecione um Bethel"
      searchPlaceholder="Buscar Bethel por nome"
      emptyMessage="Nenhum Bethel encontrado."
      onSearchChange={setSearch}
      loading={search.trim() !== name || bethels.isPending}
      error={
        bethels.isError
          ? {
              message: "Não foi possível carregar os bethéis.",
              onRetry: () => void bethels.refetch(),
            }
          : undefined
      }
      footer={
        bethels.totalPages > 1 && (
          <Pagination
            ariaLabel="Paginação de bethéis"
            currentPage={bethels.currentPage}
            totalPages={bethels.totalPages}
            setPage={bethels.setPage}
          />
        )
      }
    />
  )
}
