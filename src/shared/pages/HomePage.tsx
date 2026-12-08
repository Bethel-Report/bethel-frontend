import { Landmark, Newspaper, UsersRound } from "lucide-react"
import { useBethels } from "@/features/bethels/api/queries"
import { usePublications } from "@/features/posts/api/queries"
import { useUsers } from "@/features/users/api/queries"
import { Card } from "@/shared/components/card"
import { PostSection } from "../components/ui/PostSection"

export function HomePage() {
  const bethels = useBethels({}, 1)
  const users = useUsers({}, 1)
  const publications = usePublications({ management: true }, 1)
  const posts = usePublications({ order: "DESC" }, 5)
  const totals = [
    { label: "Total de bethéis", query: bethels, icon: Landmark },
    { label: "Total de usuários", query: users, icon: UsersRound },
    { label: "Total de postagens", query: publications, icon: Newspaper },
  ]

  return (
    <div className="w-full max-w-[1280px] space-y-7 md:space-y-8">
      <section aria-labelledby="overview-title">
        <h1
          id="overview-title"
          className="font-display text-[20px] font-bold leading-tight tracking-[-0.02em]"
        >
          Visão geral
        </h1>
        <p className="mt-1.5 text-lg text-muted-foreground">
          Acompanhe os bethéis, usuários e publicações do sistema.
        </p>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 md:mt-8 lg:grid-cols-3">
          {totals.map(({ label, query, icon: Icon }) => (
            <Card
              key={label}
              className="flex min-h-[140px] flex-col justify-between rounded-lg border-border p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-lg text-muted-foreground">{label}</p>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
              </div>
              <p className="mt-2 font-display text-2xl font-bold">
                {query.data?.totalElements ??
                  (query.isPending ? "Carregando…" : "Indisponível")}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <PostSection
        title="Últimas postagens"
        description="Publicações recentes do seu feed."
        emptyMessage="Nenhuma postagem encontrada"
        linkLabel="Ver todas as postagens"
        to="/postagens"
        icon={Newspaper}
        query={posts}
      />
    </div>
  )
}
