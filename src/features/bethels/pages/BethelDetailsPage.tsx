import { Landmark, MapPin, Newspaper, Pencil } from "lucide-react"
import { Link, useParams } from "react-router"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { usePublications } from "@/features/posts/api/queries"
import { Button } from "@/shared/components/button"
import { Card, CardContent, CardHeader } from "@/shared/components/card"
import { Separator } from "@/shared/components/separator"
import { Back } from "@/shared/components/ui/Back"
import { PostSection } from "@/shared/components/ui/PostSection"
import { StatusBadge } from "@/shared/components/ui/StatusBadge"
import { useBethel } from "../api/queries"
import { BethelStatusAction } from "../components/BethelStatusAction"
import { BethelReportDialog } from "../components/BethelReportDialog"
import { BethelQueryState } from "../components/BethelQueryState"
import { Skeleton } from "@/shared/components/skeleton"

export function BethelDetailsPage() {
  const { profile } = useAuth()
  const { id } = useParams()
  const bethelId = Number(id)
  const query = useBethel(bethelId)
  const bethel = query.data

  if (!bethel) {
    return (
      <BethelQueryState
        id={bethelId}
        isPending={query.isPending}
        loadingFallback={<Skeleton className="w-full h-[370px]" />}
        isFetching={query.isFetching}
        error={query.error}
        retry={() => void query.refetch()}
      />
    )
  }

  const permission = profile?.permission
  const canEdit = permission?.role === "GRANDE_CONSELHO"
  const canExportReport =
    canEdit ||
    (permission?.role === "CONSELHO_DE_BETHEL" &&
      permission.bethelId === bethel.id)
  const details = [
    { label: "Número cadastral", value: bethel.number },
    {
      label: "Data de fundação",
      value:
        bethel.foundationDate?.split("-").reverse().join("/") ??
        "Não informada",
    },
    { label: "Endereço", value: bethel.address },
    { label: "E-mail", value: bethel.email },
    { label: "Loja patrocinadora", value: bethel.sponsoringLodge },
  ]

  return (
    <div className="w-full max-w-[1280px] space-y-5 sm:space-y-6">
      <Back />
      <section aria-labelledby="bethel-details-title">
        <Card className="overflow-hidden rounded-lg border-border shadow-sm">
          <CardHeader className="flex sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary sm:size-14">
                <Landmark aria-hidden="true" className="size-6" />
              </div>
              <div>
                <h1
                  id="bethel-details-title"
                  className="font-display text-2xl font-bold leading-tight tracking-[-0.02em]"
                >
                  {bethel.name}
                </h1>
                <p className="mt-1 flex items-center gap-1.5 text-md text-muted-foreground">
                  <MapPin aria-hidden="true" className="size-4" />
                  {bethel.city}
                </p>
              </div>
            </div>
            <StatusBadge status={bethel.active ? "Ativo" : "Inativo"} />
          </CardHeader>
          <Separator />
          <CardContent className="p-4 sm:p-6">
            <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              {details.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-md text-muted-foreground">{label}</dt>
                  <dd className="mt-1 break-words text-lg font-semibold">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
          {canExportReport && (
            <>
              <Separator />
              <div className="flex flex-wrap justify-end gap-2 p-4 sm:p-6">
                <BethelReportDialog
                  key={`report-${bethel.id}`}
                  bethelId={bethel.id}
                />
                {canEdit && (
                  <>
                    <BethelStatusAction key={bethel.id} bethel={bethel} />
                    <Button asChild className="h-11 px-5">
                      <Link to={`/betheis/${bethel.id}/editar`}>
                        <Pencil aria-hidden="true" className="size-5" />
                        Editar bethel
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
        </Card>
      </section>
      <BethelPublications bethelId={bethel.id} management={canEdit} />
    </div>
  )
}

function BethelPublications({
  bethelId,
  management,
}: {
  bethelId: number
  management: boolean
}) {
  const query = usePublications({ bethelId, management, order: "DESC" }, 5)

  return (
    <PostSection
      title="Postagens do Bethel"
      description="Publicações estaduais, locais e destinadas a este Bethel."
      emptyMessage="Nenhuma postagem disponível para este Bethel"
      linkLabel="Ver todas as postagens do Bethel"
      to={`/postagens?bethel=${bethelId}${management ? "&management=true" : ""}`}
      icon={Newspaper}
      query={query}
      management={management}
    />
  )
}
