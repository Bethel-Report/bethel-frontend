import { Badge } from "@/shared/components/badge"

type Status =
  | "Ativo"
  | "Pendente"
  | "Inativo"
  | "Publicado"
  | "Rascunho"
  | "Encerrado"
  | "Enviado"
  | "Reaberto"

const success =
  "bg-success-foreground text-success shadow-none hover:bg-success-foreground"
const warning =
  "bg-warning-foreground text-warning shadow-none hover:bg-warning-foreground"
const muted = "bg-muted text-muted-foreground shadow-none hover:bg-muted"

const STATUS_BADGE_MAP: Record<Status, string> = {
  Ativo: success,
  Pendente: warning,
  Inativo: muted,
  Publicado: success,
  Rascunho: warning,
  Encerrado: muted,
  Enviado: success,
  Reaberto: warning,
}

type StatusBadgeProps = {
  status: Status
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <Badge
      className={`flex w-fit items-center justify-center gap-1.5 border-0 text-sm ${STATUS_BADGE_MAP[status]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status}
    </Badge>
  )
}
