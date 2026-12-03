import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactElement } from "react"
import { MemoryRouter } from "react-router"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { apiRequest } from "@/shared/api/client"
import type { PageResponse } from "@/shared/hooks/use-paginated-list"
import type { Notification } from "../api/queries"
import { NotificationMenu } from "../components/NotificationMenu"
import { NotificationsPage } from "../pages/NotificationsPage"

vi.mock("@/shared/api/client", () => ({ apiRequest: vi.fn() }))
vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({ profile: { id: 1 } }),
}))

const notification: Notification = {
  id: 8,
  userNotificationId: 42,
  title: "Novo formulário",
  content: "O formulário de presença está disponível.",
  sourceType: "FORM",
  resourceId: 5,
  bethelId: null,
  createdAt: "2026-12-01T12:00:00Z",
  seen: false,
  readAt: null,
}
const readPath = "/api/notifications/42/read"

beforeEach(() => {
  let stored = notification

  vi.mocked(apiRequest).mockImplementation(async (path, options) => {
    if (path.startsWith("/api/notifications?")) {
      const response: PageResponse<Notification> = {
        content: [stored],
        number: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
      }
      return response
    }

    if (path === "/api/notifications/unread-count") {
      return stored.seen ? 0 : 1
    }

    if (path === readPath && options?.method === "PATCH") {
      stored = { ...stored, seen: true, readAt: "2026-12-01T12:30:00Z" }
      return stored
    }

    throw new Error(`Requisição inesperada: ${path}`)
  })
})

function renderNotifications(element: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{element}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe("Página de notificações", () => {
  it("exibe a notificação e permite marcá-la como lida pelo botão", async () => {
    const user = userEvent.setup()
    renderNotifications(<NotificationsPage />)

    expect(
      await screen.findByRole("heading", { name: notification.title }),
    ).toBeInTheDocument()
    expect(screen.getByText(notification.content)).toBeInTheDocument()
    expect(screen.getByText("Não lida")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Marcar como lida" }))

    expect(apiRequest).toHaveBeenCalledWith(readPath, { method: "PATCH" })
    await waitFor(() =>
      expect(screen.queryByText("Não lida")).not.toBeInTheDocument(),
    )
    expect(screen.getByText(notification.title)).toBeInTheDocument()
  })
})

describe("Notificações do cabeçalho", () => {
  it("exibe a notificação no menu e atualiza o contador ao clicar nela", async () => {
    const user = userEvent.setup()
    renderNotifications(<NotificationMenu userId={1} />)

    await user.click(
      await screen.findByRole("button", { name: "Notificações (1 não lidas)" }),
    )
    const menu = within(
      screen.getByRole("dialog", { name: "Notificações recentes" }),
    )
    const item = await menu.findByRole("button", { name: /Novo formulário/ })
    expect(within(item).getByText(notification.content)).toBeInTheDocument()
    expect(within(item).getByText("Não lida")).toBeInTheDocument()

    await user.click(item)

    expect(apiRequest).toHaveBeenCalledWith(readPath, { method: "PATCH" })
    await waitFor(() =>
      expect(menu.queryByText("Não lida")).not.toBeInTheDocument(),
    )
    expect(
      await screen.findByRole("button", { name: "Notificações" }),
    ).toBeInTheDocument()
  })
})
