import { useState } from "react"
import { Plus, Search } from "lucide-react"
import { Link, useSearchParams } from "react-router"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { useBethelDetails } from "@/features/bethels/api/queries"
import { BethelPicker } from "@/features/bethels/components/BethelPicker"
import { Button } from "@/shared/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/select"
import { Input } from "@/shared/components/input"
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value"
import { EmptyState } from "@/shared/components/ui/EmptyState"
import { PageIndicator } from "@/shared/components/ui/PageIndicator"
import { Pagination } from "@/shared/components/ui/Pagination"
import { publicationTypes, type PublicationFilters } from "../api/publications"
import { usePublications } from "../api/queries"
import { PostCard } from "../components/PostCard"
import { PublicationQueryState } from "../components/PublicationQueryState"
import { canManagePublications, publicationTypeLabels } from "../model"

const pageSize = 6

export function PostsPage() {
  const [search, setSearch] = useState("")
  const { profile } = useAuth()
  const [params, setParams] = useSearchParams()
  const permission = profile?.permission
  const isGrandCouncil = permission?.role === "GRANDE_CONSELHO"
  const ownBethelId = permission?.bethelId ?? null
  const canManage = canManagePublications(permission)
  const management = canManage && params.get("management") === "true"
  const category = params.get("categoria")
  const type = publicationTypes.find(
    (item) => item === category || publicationTypeLabels[item] === category,
  )
  const id = Number(params.get("bethel"))
  const bethelId =
    Number.isSafeInteger(id) && id > 0 && (isGrandCouncil || id === ownBethelId)
      ? id
      : undefined
  const title = useDebouncedValue(search.trim())
  const filters: PublicationFilters = {
    type,
    bethelId,
    management,
    title: title || undefined,
  }
  const query = usePublications(filters, pageSize)
  const posts = query.items
  const bethels = useBethelDetails(
    posts.flatMap(({ bethelId }) =>
      bethelId !== null && (isGrandCouncil || bethelId === ownBethelId)
        ? [bethelId]
        : [],
    ),
  )

  function updateFilter(name: string, value?: string) {
    const next = new URLSearchParams(params)
    if (value === undefined) next.delete(name)
    else next.set(name, value)
    setParams(next)
  }

  return (
    <section aria-labelledby="posts-title" className="w-full max-w-[1280px]">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row">
        <div>
          <h1
            id="posts-title"
            className="font-display text-[20px] font-bold leading-tight tracking-[-0.02em]"
          >
            Postagens
          </h1>
          <p className="mt-1.5 text-lg text-muted-foreground">
            Acompanhe as publicações e atividades dos bethéis em um só lugar.
          </p>
        </div>
        {canManage && (
          <div className="flex w-full justify-end md:w-fit">
            <Button asChild className="h-auto px-4 py-3 text-md">
              <Link to="/postagens/novo">
                <Plus aria-hidden="true" /> Criar postagem
              </Link>
            </Button>
          </div>
        )}
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 md:mt-8">
        <div className="relative w-full md:max-w-96">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Buscar postagens por título"
            className="h-11 bg-card pl-9 shadow-none"
            placeholder="Buscar por título"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="flex w-full flex-wrap gap-3 md:w-auto">
          {isGrandCouncil && (
            <Select
              value={management ? "management" : "feed"}
              onValueChange={(value) =>
                updateFilter(
                  "management",
                  value === "management" ? "true" : undefined,
                )
              }
            >
              <SelectTrigger
                aria-label="Modo de visualização"
                className="h-11 w-full bg-card shadow-none md:w-auto"
              >
                <SelectValue className="text-md">
                  <span className="text-muted-foreground">Visualização:</span>{" "}
                  {management ? "Gerenciamento" : "Feed"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="border-0">
                <SelectItem value="feed">Feed</SelectItem>
                <SelectItem value="management">Gerenciamento</SelectItem>
              </SelectContent>
            </Select>
          )}
          {isGrandCouncil && (
            <div className="w-full md:w-[190px]">
              <BethelPicker
                allowAll
                value={bethelId?.toString() ?? "all"}
                onChange={(value) =>
                  updateFilter("bethel", value === "all" ? undefined : value)
                }
              />
            </div>
          )}
          <Select
            value={type ?? "all"}
            onValueChange={(value) =>
              updateFilter("categoria", value === "all" ? undefined : value)
            }
          >
            <SelectTrigger
              aria-label="Filtrar postagens por categoria"
              className="h-11 w-full bg-card shadow-none md:w-[190px]"
            >
              <SelectValue className="text-md">
                <span className="text-muted-foreground">Categoria:</span>{" "}
                {type ? publicationTypeLabels[type] : "Todas"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="border-0">
              <SelectItem value="all">Todas</SelectItem>
              {publicationTypes.map((item) => (
                <SelectItem key={item} value={item}>
                  {publicationTypeLabels[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-5">
        {query.isPending || query.isError ? (
          <PublicationQueryState
            title="Não foi possível carregar as postagens"
            {...query}
          />
        ) : posts.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                bethelName={
                  post.bethelId === null
                    ? undefined
                    : bethels.get(post.bethelId)?.name
                }
                bethelCity={
                  post.bethelId === null
                    ? undefined
                    : bethels.get(post.bethelId)?.city
                }
                management={management}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nenhuma postagem encontrada."
            description={
              type || bethelId || management
                ? "Ajuste os filtros ou tente outra busca."
                : title
                  ? "Confira o título digitado ou busque por outro termo."
                  : "As postagens disponíveis aparecerão aqui."
            }
          />
        )}
      </div>

      {!query.isPending && !query.isError && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-md text-muted-foreground">
          <PageIndicator
            firstItem={query.firstItem}
            lastItem={query.lastItem}
            totalItems={query.totalItems}
          />
          <Pagination
            ariaLabel="Paginação de postagens"
            currentPage={query.currentPage}
            totalPages={query.totalPages}
            setPage={query.setPage}
          />
        </div>
      )}
    </section>
  )
}
