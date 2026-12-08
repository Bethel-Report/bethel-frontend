import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { Check, ChevronDown } from "lucide-react"
import { normalizeSearchText } from "@/lib/utils"
import { Button } from "./button"
import { Input } from "./input"
import { Popover, PopoverContent, PopoverTrigger } from "./popover"

type SearchableSelectOption = {
  value: string
  label: string
}

type SearchableSelectProps = {
  label: string
  value: string
  options: SearchableSelectOption[]
  onValueChange: (value: string) => void
  onSearchChange?: (search: string) => void
  selectedLabel?: string
  showLabel?: boolean
  disabled?: boolean
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  loading?: boolean
  error?: { message: string; onRetry: () => void }
  footer?: ReactNode
}

export function SearchableSelect({
  label,
  value,
  options,
  onValueChange,
  onSearchChange,
  selectedLabel,
  showLabel,
  disabled,
  placeholder = "Selecione uma opção",
  searchPlaceholder = "Buscar opções",
  emptyMessage = "Nenhuma opção encontrada.",
  loading,
  error,
  footer,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [activeValue, setActiveValue] = useState<string>()
  const searchRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const searchText = normalizeSearchText(search.trim())
  const matches = onSearchChange
    ? options
    : options.filter((option) =>
        normalizeSearchText(option.label).includes(searchText),
      )
  const available = loading || error ? [] : matches
  const activeIndex = available.findIndex(
    (option) => option.value === activeValue,
  )
  const displayLabel =
    selectedLabel ?? options.find((option) => option.value === value)?.label
  const optionId = (index: number) => `${listId}-${index}`

  function changeOpen(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) {
      setActiveValue(undefined)
      setSearch("")
      onSearchChange?.("")
    }
  }

  function select(option: SearchableSelectOption) {
    onValueChange(option.value)
    changeOpen(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault()
      if (activeIndex >= 0) select(available[activeIndex])
      return
    }

    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    event.preventDefault()
    if (available.length === 0) return
    const nextIndex =
      event.key === "ArrowDown"
        ? Math.min(activeIndex + 1, available.length - 1)
        : activeIndex < 0
          ? available.length - 1
          : Math.max(activeIndex - 1, 0)
    setActiveValue(available[nextIndex].value)
    document
      .getElementById(optionId(nextIndex))
      ?.scrollIntoView({ block: "nearest" })
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={label}
          disabled={disabled}
          className="h-11 w-full min-w-0 justify-between bg-card px-3 font-normal shadow-none"
        >
          <span className="truncate text-left">
            {showLabel && (
              <>
                <span className="text-muted-foreground">{label}:</span>{" "}
              </>
            )}
            {displayLabel ?? (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
          </span>
          <ChevronDown aria-hidden="true" className="size-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label={label}
        align="start"
        className="flex max-h-[var(--radix-popover-content-available-height)] w-[var(--radix-popover-trigger-width)] min-w-44 flex-col gap-2 overflow-y-auto p-2"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          searchRef.current?.focus()
        }}
      >
        <Input
          ref={searchRef}
          role="combobox"
          aria-label={searchPlaceholder}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded
          aria-activedescendant={
            activeIndex >= 0 ? optionId(activeIndex) : undefined
          }
          placeholder={searchPlaceholder}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setActiveValue(undefined)
            onSearchChange?.(event.target.value)
          }}
          onKeyDown={handleKeyDown}
        />
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          aria-busy={loading}
          className="max-h-56 overflow-y-auto"
        >
          {available.map((option, index) => (
            <li
              key={option.value}
              id={optionId(index)}
              role="option"
              aria-selected={option.value === value}
              data-active={index === activeIndex}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-2 text-md hover:bg-accent data-[active=true]:bg-accent"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(option)}
            >
              <span>{option.label}</span>
              {option.value === value && (
                <Check aria-hidden="true" className="size-4 shrink-0" />
              )}
            </li>
          ))}
        </ul>
        {loading ? (
          <p role="status" className="px-2 text-md text-muted-foreground">
            Buscando opções…
          </p>
        ) : error ? (
          <div className="space-y-2 px-2">
            <p role="alert" className="text-md text-destructive">
              {error.message}
            </p>
            <Button type="button" variant="outline" onClick={error.onRetry}>
              Tentar novamente
            </Button>
          </div>
        ) : (
          <>
            {available.length === 0 && (
              <p role="status" className="px-2 text-md text-muted-foreground">
                {emptyMessage}
              </p>
            )}
            {footer}
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
