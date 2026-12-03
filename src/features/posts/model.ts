import type { AuthPermission } from "@/features/auth/types"
import type { Publication, PublicationType } from "./api/publications"

export const publicationTypeLabels: Record<PublicationType, string> = {
  ACTIVITY: "Atividade",
  GUIDANCE: "Orientação",
  ANNOUNCEMENT: "Comunicado",
}

export function canManagePublications(permission?: AuthPermission | null) {
  return (
    permission?.role === "GRANDE_CONSELHO" ||
    (permission?.role === "CONSELHO_DE_BETHEL" && permission.bethelId !== null)
  )
}

export function canManagePublication(
  permission: AuthPermission | null | undefined,
  bethelId: number | null,
) {
  return (
    permission?.role === "GRANDE_CONSELHO" ||
    (permission?.role === "CONSELHO_DE_BETHEL" &&
      bethelId !== null &&
      permission.bethelId === bethelId)
  )
}

export function publicationUrl(id: number, management = false) {
  return `/postagens/${id}${management ? "?management=true" : ""}`
}

export const publicationAudienceLabels = {
  ALL_BETHELS: "Todos os bethéis",
  BETHELS: "Bethéis selecionados",
  USERS: "Usuários selecionados",
}

export function publicationBethelLabel(
  { audience, bethelId }: Pick<Publication, "audience" | "bethelId">,
  name?: string,
) {
  if (audience === "ALL_BETHELS") return "Abrangência estadual"
  if (bethelId === null) return publicationAudienceLabels[audience]
  return name ?? `Bethel #${bethelId}`
}
