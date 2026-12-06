import { AuthGate } from "@/features/auth/components/AuthGate"
import { AdmissionPage } from "@/features/auth/pages/AdmissionPage"
import { AuthErrorPage } from "@/features/auth/pages/AuthErrorPage"
import { lazy, Suspense, useLayoutEffect, useRef } from "react"
import { recordPageView } from "@/observability"
import { AppLayout } from "@/shared/layouts/AppLayout"
import { NotFoundPage } from "@/shared/layouts/NotFoundPage"
import {
  BrowserRouter,
  createRoutesFromElements,
  matchRoutes,
  Route,
  useLocation,
  useRoutes,
} from "react-router"
import { LoadingPage } from "@/shared/pages/LoadingPage"

const HomePage = lazy(() =>
  import("@/shared/pages/HomePage").then((m) => ({ default: m.HomePage })),
)
const ComponentsPage = lazy(() =>
  import("@/shared/pages/ComponentsPage").then((m) => ({
    default: m.ComponentsPage,
  })),
)
const UsersPage = lazy(() =>
  import("@/features/users/pages/UsersPage").then((m) => ({
    default: m.UsersPage,
  })),
)
const FinancesPage = lazy(() =>
  import("@/features/finances/pages/FinancesPage").then((m) => ({
    default: m.FinancesPage,
  })),
)
const FormsIndexPage = lazy(() =>
  import("@/features/forms/pages/FormsIndexPage").then((m) => ({
    default: m.FormsIndexPage,
  })),
)
const NewFormPage = lazy(() =>
  import("@/features/forms/pages/NewFormPage").then((m) => ({
    default: m.NewFormPage,
  })),
)
const AnswerFormPage = lazy(() =>
  import("@/features/forms/pages/AnswerFormPage").then((m) => ({
    default: m.AnswerFormPage,
  })),
)
const ReportDetailsPage = lazy(() =>
  import("@/features/forms/pages/ReportDetailsPage").then((m) => ({
    default: m.ReportDetailsPage,
  })),
)
const FormDetailsPage = lazy(() =>
  import("@/features/forms/pages/FormDetailsPage").then((m) => ({
    default: m.FormDetailsPage,
  })),
)
const EditFormStructurePage = lazy(() =>
  import("@/features/forms/pages/EditFormStructurePage").then((m) => ({
    default: m.EditFormStructurePage,
  })),
)
const BethelsPage = lazy(() =>
  import("@/features/bethels/pages/BethelsPage").then((m) => ({
    default: m.BethelsPage,
  })),
)
const PostsPage = lazy(() =>
  import("@/features/posts/pages/PostsPage").then((m) => ({
    default: m.PostsPage,
  })),
)
const NewPostPage = lazy(() =>
  import("@/features/posts/pages/NewPostPage").then((m) => ({
    default: m.NewPostPage,
  })),
)
const EditPostPage = lazy(() =>
  import("@/features/posts/pages/EditPostPage").then((m) => ({
    default: m.EditPostPage,
  })),
)
const PostDetailsPage = lazy(() =>
  import("@/features/posts/pages/PostDetailsPage").then((m) => ({
    default: m.PostDetailsPage,
  })),
)
const NewBethelPage = lazy(() =>
  import("@/features/bethels/pages/NewBethelPage").then((m) => ({
    default: m.NewBethelPage,
  })),
)
const EditBethelPage = lazy(() =>
  import("@/features/bethels/pages/EditBethelPage").then((m) => ({
    default: m.EditBethelPage,
  })),
)
const BethelDetailsPage = lazy(() =>
  import("@/features/bethels/pages/BethelDetailsPage").then((m) => ({
    default: m.BethelDetailsPage,
  })),
)
const NewUserPage = lazy(() =>
  import("@/features/users/pages/NewUserPage").then((m) => ({
    default: m.NewUserPage,
  })),
)
const EditUserPage = lazy(() =>
  import("@/features/users/pages/EditUserPage").then((m) => ({
    default: m.EditUserPage,
  })),
)

const UserDetailsPage = lazy(() =>
  import("@/features/users/pages/UserDetailsPage").then((m) => ({
    default: m.UserDetailsPage,
  })),
)
const NotificationsPage = lazy(() =>
  import("@/features/notifications/pages/NotificationsPage").then((m) => ({
    default: m.NotificationsPage,
  })),
)
const ProfilePage = lazy(() =>
  import("@/features/users/pages/ProfilePage").then((m) => ({
    default: m.ProfilePage,
  })),
)
const LoginPage = lazy(() =>
  import("@/features/auth/pages/LoginPage").then((m) => ({
    default: m.LoginPage,
  })),
)

const appRoutes = createRoutesFromElements(
  <Route element={<AuthGate />}>
    <Route path="/admission/complete" element={<AdmissionPage />} />
    <Route path="/auth/error" element={<AuthErrorPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/componentes" element={<ComponentsPage />} />
    <Route element={<AppLayout />}>
      <Route index path="/" element={<HomePage />} />
      <Route path="/perfil" element={<ProfilePage />} />
      <Route path="/notificacoes" element={<NotificationsPage />} />

      <Route path="/betheis" element={<BethelsPage />} />
      <Route path="/betheis/:id/editar" element={<EditBethelPage />} />
      <Route path="/betheis/:id" element={<BethelDetailsPage />} />
      <Route path="/betheis/novo" element={<NewBethelPage />} />
      <Route path="/postagens" element={<PostsPage />} />
      <Route path="/postagens/:id" element={<PostDetailsPage />} />
      <Route path="/postagens/novo" element={<NewPostPage />} />
      <Route path="/postagens/:id/editar" element={<EditPostPage />} />
      <Route path="/membros" element={<UsersPage />} />
      <Route path="/financas" element={<FinancesPage />} />
      <Route path="/formularios" element={<FormsIndexPage />} />
      <Route path="/formularios/novo" element={<NewFormPage />} />
      <Route path="/formularios/:id/responder" element={<AnswerFormPage />} />
      <Route
        path="/formularios/:id/respostas/:reportId"
        element={<ReportDetailsPage />}
      />
      <Route path="/formularios/:id" element={<FormDetailsPage />} />
      <Route
        path="/formularios/:id/estrutura"
        element={<EditFormStructurePage />}
      />
      <Route path="/membros/:id" element={<UserDetailsPage />} />
      <Route path="/membros/:id/editar" element={<EditUserPage />} />
      <Route path="/membros/novo" element={<NewUserPage />} />
    </Route>
    <Route path="*" element={<NotFoundPage />} />
  </Route>,
)

function RoutedPages() {
  const { pathname } = useLocation()
  const lastPathname = useRef<string>(undefined)
  const page = useRoutes(appRoutes)

  useLayoutEffect(() => {
    if (lastPathname.current === pathname) return
    lastPathname.current = pathname

    const route = matchRoutes(appRoutes, { pathname })?.at(-1)?.route.path
    recordPageView(route && route !== "*" ? route : "not_found")
  }, [pathname])

  return <Suspense fallback={<LoadingPage />}>{page}</Suspense>
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <RoutedPages />
    </BrowserRouter>
  )
}
