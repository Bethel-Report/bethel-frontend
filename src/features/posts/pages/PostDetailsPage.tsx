import { useState } from "react"
import { Landmark, Newspaper, Paperclip, Pencil, Trash } from "lucide-react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { useBethel } from "@/features/bethels/api/queries"
import { ApiError } from "@/shared/api/client"
import { Badge } from "@/shared/components/badge"
import { Button } from "@/shared/components/button"
import { Card, CardContent } from "@/shared/components/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/dialog"
import { Separator } from "@/shared/components/separator"
import { Back } from "@/shared/components/ui/Back"
import { ConfirmationDialog } from "@/shared/components/ui/ConfirmationDialog"
import { useDeletePublication, usePublication } from "../api/queries"
import { PublicationAttachments } from "../components/PublicationAttachments"
import { PublicationQueryState } from "../components/PublicationQueryState"
import { formatPostDate } from "../formatPostDate"
import {
  canManagePublication,
  canManagePublications,
  publicationBethelLabel,
  publicationTypeLabels,
} from "../model"

export function PostDetailsPage() {
  const { profile } = useAuth()
  const permission = profile?.permission
  const id = Number(useParams().id)
  const [params] = useSearchParams()
  const management =
    canManagePublications(permission) && params.get("management") === "true"
  const query = usePublication(id, management)
  const post = query.data
  const bethelId = post?.bethelId
  const bethel = useBethel(
    permission?.role === "GRANDE_CONSELHO" || permission?.bethelId === bethelId
      ? (bethelId ?? 0)
      : 0,
  )
  const navigate = useNavigate()
  const listUrl = management ? "/postagens?management=true" : "/postagens"

  if (!post || query.isError) {
    const notFound =
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      (query.error instanceof ApiError && query.error.status === 404)
    return (
      <section className="w-full max-w-[1280px]">
        {notFound ? (
          <Card className="rounded-lg border-border p-6 shadow-sm">
            <h1 className="font-display text-lg font-bold">
              Postagem não encontrada
            </h1>
            <p className="mt-2 text-md text-muted-foreground">
              Não encontramos uma postagem com este identificador.
            </p>
            <Button asChild variant="outline" className="mt-5 h-11 px-5">
              <Link to={listUrl}>Voltar para postagens</Link>
            </Button>
          </Card>
        ) : (
          <>
            <Back onBack={() => navigate(listUrl)} />
            <PublicationQueryState
              title="Não foi possível carregar a postagem"
              {...query}
            />
          </>
        )}
      </section>
    )
  }

  const date = post.activityDate ?? post.createdAt
  const canManage = canManagePublication(permission, post.bethelId)
  const targets =
    post.audience === "BETHELS"
      ? (post.targetBethelIds ?? [])
      : post.audience === "USERS"
        ? (post.targetUserIds ?? [])
        : []

  return (
    <section
      aria-labelledby="post-details-title"
      className="w-full max-w-[1280px]"
    >
      <Back onBack={() => navigate(listUrl)} />
      <Card className="overflow-hidden rounded-lg border-border shadow-sm">
        <div className="flex h-52 items-center justify-center bg-secondary text-primary sm:h-72 lg:h-80">
          <Newspaper aria-hidden="true" className="size-12" />
        </div>
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <Badge className="border-0 bg-secondary px-2 py-1 text-xs uppercase text-primary shadow-none hover:bg-secondary">
              {publicationTypeLabels[post.type]}
            </Badge>
            <time dateTime={date} className="text-sm text-muted-foreground">
              {formatPostDate(date)}
            </time>
          </div>
          <h1
            id="post-details-title"
            className="mt-4 break-words font-display text-2xl font-bold leading-tight tracking-[-0.02em] sm:text-3xl"
          >
            {post.title}
          </h1>
          <p className="mt-5 whitespace-pre-line break-words text-lg leading-relaxed text-muted-foreground">
            {post.content}
          </p>
          <Separator className="my-7" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <Landmark aria-hidden="true" className="size-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Publicado por</p>
                {bethel.data ? (
                  <Link
                    to={`/betheis/${bethel.data.id}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {bethel.data.name} · {bethel.data.city}
                  </Link>
                ) : (
                  <span className="font-semibold">
                    {publicationBethelLabel(post)}
                  </span>
                )}
              </div>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button type="button" variant="ghost">
                  <Paperclip aria-hidden="true" /> Anexos
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[85dvh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Anexos da postagem</DialogTitle>
                  <DialogDescription>{post.title}</DialogDescription>
                </DialogHeader>
                <PublicationAttachments
                  key={id}
                  id={id}
                  management={management}
                  canManage={canManage}
                />
              </DialogContent>
            </Dialog>
          </div>
          {targets.length > 0 && (
            <div className="mt-5">
              <p
                id="post-recipients-label"
                className="text-sm text-muted-foreground"
              >
                Destinatários
              </p>
              <ul
                aria-labelledby="post-recipients-label"
                className="mt-2 flex flex-wrap gap-2"
              >
                {targets.map(({ id, name }) => (
                  <li key={id} className="min-w-0">
                    <Badge variant="secondary" className="break-all">
                      {name}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
        {canManage && (
          <>
            <Separator />
            <div className="flex flex-col-reverse flex-wrap justify-end gap-2 p-4 sm:flex-row sm:gap-4 sm:p-6">
              <DeletePost key={id} id={id} listUrl={listUrl} />
              <Button asChild className="h-11 px-5">
                <Link to={`/postagens/${id}/editar`}>
                  <Pencil aria-hidden="true" className="size-5" /> Editar
                  postagem
                </Link>
              </Button>
            </div>
          </>
        )}
      </Card>
    </section>
  )
}

function DeletePost({ id, listUrl }: { id: number; listUrl: string }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const remove = useDeletePublication(id)

  return (
    <ConfirmationDialog
      trigger={
        <Button type="button" variant="outline" className="h-11 px-5">
          <Trash aria-hidden="true" className="size-5" /> Remover postagem
        </Button>
      }
      open={open}
      onOpenChange={(nextOpen) => {
        remove.reset()
        setOpen(nextOpen)
      }}
      title="Excluir postagem?"
      description="A postagem e seus anexos serão excluídos."
      confirmLabel="Excluir postagem"
      isPending={remove.isPending}
      onConfirm={() =>
        remove.mutate(undefined, {
          onSuccess: () => navigate(listUrl, { replace: true }),
        })
      }
      error={
        remove.isError
          ? remove.error instanceof ApiError
            ? remove.error.message
            : "Não foi possível excluir a postagem."
          : undefined
      }
    />
  )
}
