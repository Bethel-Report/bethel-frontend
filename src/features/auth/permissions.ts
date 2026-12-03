import { matchRoutes } from "react-router"
import type { Role } from "./types"

export const roleNames: Record<Role, string> = {
  GRANDE_CONSELHO: "Grande Conselho",
  CONSELHO_DE_BETHEL: "Conselho de Bethel",
  MEMBRO_ATIVO: "Membro ativo",
  MEMBRO_DE_MAIORIDADE: "Membro de maioridade",
}

export const pagesByRole: Record<Role, readonly string[]> = {
  GRANDE_CONSELHO: [
    "/",
    "/perfil",
    "/notificacoes",
    "/betheis",
    "/betheis/novo",
    "/betheis/:id",
    "/betheis/:id/editar",
    "/postagens",
    "/postagens/novo",
    "/postagens/:id",
    "/postagens/:id/editar",
    "/membros",
    "/membros/novo",
    "/membros/:id",
    "/membros/:id/editar",
    "/financas",
    "/formularios",
    "/formularios/novo",
    "/formularios/:id",
    "/formularios/:id/respostas/:reportId",
    "/formularios/:id/estrutura",
  ],
  CONSELHO_DE_BETHEL: [
    "/perfil",
    "/notificacoes",
    "/betheis/:id",
    "/postagens",
    "/postagens/novo",
    "/postagens/:id",
    "/postagens/:id/editar",
    "/membros",
    "/membros/novo",
    "/membros/:id",
    "/membros/:id/editar",
    "/financas",
    "/formularios",
    "/formularios/:id/responder",
  ],
  MEMBRO_ATIVO: [
    "/perfil",
    "/notificacoes",
    "/postagens",
    "/postagens/:id",
    "/betheis/:id",
  ],
  MEMBRO_DE_MAIORIDADE: [
    "/perfil",
    "/notificacoes",
    "/postagens",
    "/postagens/:id",
    "/betheis/:id",
  ],
}

const pageRoutes = [...new Set(Object.values(pagesByRole).flat())].map(
  (path) => ({ path }),
)

export function canAccess(role: Role | undefined, path: string) {
  if (!role) return false

  const page = matchRoutes(pageRoutes, path)?.[0]?.route.path

  return page !== undefined && pagesByRole[role].includes(page)
}
