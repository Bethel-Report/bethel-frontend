import { useAuth } from "@/features/auth/hooks/useAuth"
import { canAccess, roleNames } from "@/features/auth/permissions"
import {
  Bell,
  LayoutDashboard,
  Landmark,
  Users,
  Newspaper,
  ClipboardList,
  Wallet,
} from "lucide-react"
import { matchPath, Outlet, useLocation } from "react-router"
import { Footer } from "@/app/components/Footer"
import { Main } from "@/app/components/Main"
import { Header } from "@/app/components/Header"
import { Navbar } from "@/app/components/Navbar"
import { SidebarProvider } from "@/shared/components/sidebar"

const navItems = [
  { to: "/", label: "Visão geral", icon: LayoutDashboard, group: "PRINCIPAL" },
  { to: "/betheis", label: "Bethéis", icon: Landmark, group: "" },
  { to: "/membros", label: "Usuários e membros", icon: Users, group: "" },
  { to: "/postagens", label: "Postagens", icon: Newspaper, group: "" },
  { to: "/notificacoes", label: "Notificações", icon: Bell, group: "" },
  {
    to: "/formularios",
    label: "Formulários",
    icon: ClipboardList,
    group: "GESTÃO",
  },
  { to: "/financas", label: "Finanças", icon: Wallet, group: "" },
]

const pageRoutes = [
  {
    path: "/formularios/:id/respostas/:reportId",
    title: "Detalhe da resposta",
    navPath: "/formularios",
  },
  {
    path: "/formularios/:id/responder",
    title: "Responder formulário",
    navPath: "/formularios",
  },
  {
    path: "/formularios/novo",
    title: "Criar formulário",
    navPath: "/formularios",
  },
  { path: "/betheis/novo", title: "Criar Bethel", navPath: "/betheis" },
  { path: "/betheis/:id/editar", title: "Editar Bethel", navPath: "/betheis" },
  { path: "/betheis/:id", title: "Detalhes do Bethel", navPath: "/betheis" },
  { path: "/membros/novo", title: "Adicionar membro", navPath: "/membros" },
  { path: "/membros/:id", title: "Detalhes do membro", navPath: "/membros" },
  {
    path: "/formularios/:id/estrutura",
    title: "Editar formulário",
    navPath: "/formularios",
  },
  {
    path: "/formularios/:id",
    title: "Detalhes do formulário",
    navPath: "/formularios",
  },
  { path: "/postagens/novo", title: "Criar postagem", navPath: "/postagens" },
  {
    path: "/postagens/:id/editar",
    title: "Editar postagem",
    navPath: "/postagens",
  },
  {
    path: "/postagens/:id",
    title: "Detalhes da postagem",
    navPath: "/postagens",
  },
  { path: "/perfil", title: "Meu perfil" },
  { path: "/notificacoes", title: "Notificações", navPath: "/notificacoes" },
  { path: "/consolidado", title: "Relatório consolidado" },
]

export function AppLayout() {
  const { pathname } = useLocation()
  const { profile: user } = useAuth()
  const role = user?.permission?.role
  const profile = role ? roleNames[role] : ""
  const isMember = profile.startsWith("Membro")

  const pageRoute = pageRoutes.find(({ path }) => matchPath(path, pathname))
  const current =
    pageRoute?.title ??
    navItems.find((item) => item.to === pathname)?.label ??
    "Bethel Report"
  const navPathname = pageRoute?.navPath ?? pathname

  const ownBethelId = user?.permission?.bethelId
  const availableNavItems = navItems
    .map((item) =>
      item.to === "/betheis" && role !== "GRANDE_CONSELHO" && ownBethelId
        ? { ...item, to: `/betheis/${ownBethelId}`, label: "Meu Bethel" }
        : item,
    )
    .filter((item) => canAccess(role, item.to))
  const activeNavPath =
    navPathname === "/betheis" && role !== "GRANDE_CONSELHO"
      ? pathname
      : navPathname

  if (pathname === "/acesso") return <Outlet />

  return (
    <SidebarProvider mobileBreakpoint={1024}>
      <Navbar
        pathname={activeNavPath}
        navItems={availableNavItems}
        isMember={isMember}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header current={current} />
        <Main>
          <Outlet />
        </Main>
        <Footer />
      </div>
    </SidebarProvider>
  )
}
