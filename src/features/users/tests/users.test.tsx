import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError, apiRequest } from "@/shared/api/client"
import type { PageResponse } from "@/shared/hooks/use-paginated-list"
import type { User, UserInput, UserPermission } from "../api/users"
import { ProfilePage } from "../pages/ProfilePage"
import { EditUserPage } from "../pages/EditUserPage"
import { NewUserPage } from "../pages/NewUserPage"
import { UserDetailsPage } from "../pages/UserDetailsPage"
import { UsersPage } from "../pages/UsersPage"

vi.mock(import("@/shared/api/client"), async (importOriginal) => ({
  ...(await importOriginal()),
  apiRequest: vi.fn(),
}))
const { useAuth, logout } = vi.hoisted(() => ({
  useAuth: vi.fn(),
  logout: vi.fn().mockResolvedValue(undefined),
}))
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth }))

const memberInput: UserInput = {
  name: "Ana Lima",
  email: "ana@example.com",
  birthday: "2000-05-20",
  city: "Fortaleza",
  address: "Rua das Flores, 10",
  volunteer: false,
  masonicRelationship: false,
  member: true,
  sponsorship: false,
}
const member: User = { ...memberInput, id: 42, active: true }
const memberPath = "/api/users/42"
const permissionPath = "/api/permissions/8"

beforeEach(() => {
  vi.mocked(apiRequest).mockClear()
  logout.mockClear()
  useAuth.mockReturnValue({
    profile: {
      ...member,
      id: 1,
      permission: {
        role: "CONSELHO_DE_BETHEL",
        bethelId: 7,
        bethelName: "Bethel Aurora",
      },
    },
    logout,
  })
  let storedMember = member
  let permission: UserPermission | null = {
    id: 8,
    userId: member.id,
    bethelId: 7,
    role: "MEMBRO_ATIVO",
    active: true,
  }

  vi.mocked(apiRequest).mockImplementation(async (path, options) => {
    const method = options?.method ?? "GET"

    if (method === "GET" && path.startsWith("/api/users?")) {
      const response: PageResponse<User> = {
        content: [storedMember],
        number: 0,
        size: 6,
        totalElements: 1,
        totalPages: 1,
      }
      return response
    }

    if (path === memberPath && method === "GET") return storedMember
    if (path === memberPath && method === "PUT") {
      const input = JSON.parse(String(options?.body)) as UserInput
      storedMember = { ...storedMember, ...input }
      return storedMember
    }

    if (path === "/api/invitations" && method === "POST") {
      return { id: 10, status: "PENDING" }
    }

    if (path === "/api/permissions/users/42" && method === "GET") {
      if (permission) return permission
      throw new ApiError(404, "Permissão não encontrada.")
    }

    if (path === "/api/bethels/7" && method === "GET") {
      return { id: 7, name: "Bethel Aurora" }
    }

    if (path === "/api/users/me/delete" && method === "DELETE") return

    if (path === permissionPath && method === "DELETE") {
      permission = null
      return
    }

    throw new Error(`Requisição inesperada: ${method} ${path}`)
  })
})

function renderUsers(path = "/membros") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/perfil" element={<ProfilePage />} />
          <Route path="/membros" element={<UsersPage />} />
          <Route path="/membros/novo" element={<NewUserPage />} />
          <Route path="/membros/:id" element={<UserDetailsPage />} />
          <Route path="/membros/:id/editar" element={<EditUserPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe("Usuários e membros", () => {
  it("abre os detalhes de um membro pela listagem", async () => {
    const user = userEvent.setup()
    renderUsers()
    const table = within(screen.getByRole("table"))
    await user.click(
      await table.findByRole("link", { name: "Visualizar Ana Lima" }),
    )

    const details = await screen.findByRole("region", {
      name: "Dados pessoais",
    })
    expect(within(details).getByText(member.email)).toBeInTheDocument()
    expect(await screen.findByText("Bethel Aurora")).toBeInTheDocument()
  })

  it("envia um convite para o Bethel do perfil e volta para a listagem", async () => {
    const user = userEvent.setup()
    renderUsers()

    await user.click(screen.getByRole("link", { name: "Convidar membro" }))
    await user.type(
      screen.getByRole("textbox", { name: "E-mail" }),
      "nova@example.com",
    )
    await user.click(screen.getByRole("combobox", { name: "Perfil" }))
    await user.click(
      await screen.findByRole("option", { name: "Membro ativo" }),
    )
    await user.click(screen.getByRole("button", { name: "Enviar convite" }))

    expect(
      await screen.findByRole("heading", { name: "Usuários e membros" }),
    ).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith("/api/invitations", {
      method: "POST",
      body: JSON.stringify({
        email: "nova@example.com",
        role: "MEMBRO_ATIVO",
        bethelId: 7,
      }),
    })
  })

  it("edita o cadastro e exibe o nome atualizado nos detalhes", async () => {
    const user = userEvent.setup()
    renderUsers("/membros/42")

    await user.click(await screen.findByRole("link", { name: "Editar membro" }))
    const name = await screen.findByRole("textbox", { name: /Nome completo/ })
    expect(name).toHaveValue(member.name)
    await user.clear(name)
    await user.type(name, "Ana Maria Lima")
    await user.click(screen.getByRole("button", { name: "Salvar cadastro" }))

    expect(await screen.findByText("Ana Maria Lima")).toBeInTheDocument()
    const request = vi
      .mocked(apiRequest)
      .mock.calls.find(
        ([path, options]) => path === memberPath && options?.method === "PUT",
      )
    expect(request).toBeDefined()
    expect(JSON.parse(String(request?.[1]?.body))).toEqual({
      ...memberInput,
      name: "Ana Maria Lima",
    })
  })

  it("remove a permissão após confirmação e exibe o membro sem vínculo", async () => {
    const user = userEvent.setup()
    renderUsers("/membros/42")

    await user.click(
      await screen.findByRole("button", { name: "Remover permissão" }),
    )
    const dialog = within(
      screen.getByRole("dialog", { name: "Remover permissão?" }),
    )
    await user.click(dialog.getByRole("button", { name: "Remover permissão" }))

    expect(
      await screen.findByText("Usuário sem permissão vinculada."),
    ).toBeInTheDocument()
    expect(screen.getByText(member.email)).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(permissionPath, {
      method: "DELETE",
    })
  })
})

describe("Exclusão da própria conta", () => {
  const path = "/api/users/me/delete"

  it("oculta a opção para o Grande Conselho", () => {
    useAuth.mockReturnValue({
      profile: { ...member, permission: { role: "GRANDE_CONSELHO" } },
      logout,
    })
    renderUsers("/perfil")
    expect(
      screen.queryByRole("button", { name: "Excluir conta" }),
    ).not.toBeInTheDocument()
  })

  it("exclui a conta sem corpo após confirmação e encerra a sessão", async () => {
    const user = userEvent.setup()
    renderUsers("/perfil")
    const trigger = screen.getByRole("button", { name: "Excluir conta" })
    await user.click(trigger)
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Cancelar",
      }),
    )
    expect(apiRequest).not.toHaveBeenCalled()
    expect(logout).not.toHaveBeenCalled()

    await user.click(trigger)
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Excluir conta",
      }),
    )
    await waitFor(() => expect(logout).toHaveBeenCalledOnce())
    expect(apiRequest).toHaveBeenCalledExactlyOnceWith(path, {
      method: "DELETE",
    })
  })

  it("exibe o erro da API e mantém a sessão se a exclusão falhar", async () => {
    const user = userEvent.setup()
    vi.mocked(apiRequest).mockRejectedValueOnce(
      new ApiError(403, "Exclusão não permitida."),
    )
    renderUsers("/perfil")
    await user.click(screen.getByRole("button", { name: "Excluir conta" }))
    const dialog = within(screen.getByRole("dialog"))
    await user.click(dialog.getByRole("button", { name: "Excluir conta" }))
    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Exclusão não permitida.",
    )
    expect(logout).not.toHaveBeenCalled()
  })
})
