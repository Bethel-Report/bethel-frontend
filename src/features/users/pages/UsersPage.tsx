import { useState } from "react"
import { Plus, Search } from "lucide-react"
import { Link } from "react-router"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { Button } from "@/shared/components/button"
import { Input } from "@/shared/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/select"
import { PageIndicator } from "@/shared/components/ui/PageIndicator"
import { Pagination } from "@/shared/components/ui/Pagination"
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value"
import { useUsers } from "../api/queries"
import { BethelPicker } from "@/features/bethels/components/BethelPicker"
import { UsersTable } from "../components/UsersTable"
import { UsersList } from "../components/UsersList"

const pageSize = 6

export function UsersPage() {
  const { profile } = useAuth()
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [bethel, setBethel] = useState("all")
  const isGrandCouncil = profile?.permission?.role === "GRANDE_CONSELHO"

  const email = useDebouncedValue(query.trim())
  const users = useUsers(
    {
      email: email || undefined,
      status: status === "all" ? undefined : status === "Ativo",
      bethelId: isGrandCouncil && bethel !== "all" ? Number(bethel) : undefined,
    },
    pageSize,
  )

  return (
    <section
      aria-labelledby="users-title"
      className="w-full max-w-[1280px] space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 id="users-title" className="font-display text-[20px] font-bold">
          Usuários e membros
        </h1>
        <Button asChild className="h-auto px-4 py-3 text-md">
          <Link to="/membros/novo">
            <Plus aria-hidden="true" />
            Convidar membro
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="relative w-full md:max-w-96">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Buscar usuários por e-mail"
            className="h-11 bg-card pl-9 shadow-none"
            placeholder="Buscar por e-mail"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="ml-auto flex w-full flex-col items-start gap-2 md:w-auto md:flex-row">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger
              aria-label="Filtrar por situação"
              className="h-11 w-full bg-card shadow-none md:w-[165px]"
            >
              <SelectValue>
                <span className="text-muted-foreground">Situação:</span>{" "}
                {status === "all" ? "Todos" : status}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="border-0">
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="Ativo">Ativo</SelectItem>
              <SelectItem value="Inativo">Inativo</SelectItem>
            </SelectContent>
          </Select>
          {isGrandCouncil && (
            <div className="w-full md:w-48">
              <BethelPicker value={bethel} onChange={setBethel} allowAll />
            </div>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="hidden md:block">
          <UsersTable query={users} pageSize={pageSize} />
        </div>
        <div className="md:hidden">
          <UsersList query={users} pageSize={pageSize} />
        </div>
        {users.isSuccess && !users.isFetching && users.items.length > 0 && (
          <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 border-t border-border px-5 text-md text-muted-foreground">
            <PageIndicator
              firstItem={users.firstItem}
              lastItem={users.lastItem}
              totalItems={users.totalItems}
            />
            <Pagination
              ariaLabel="Paginação de usuários"
              currentPage={users.currentPage}
              totalPages={users.totalPages}
              setPage={users.setPage}
            />
          </div>
        )}
      </div>
    </section>
  )
}
