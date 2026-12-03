import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { apiRequest } from "@/shared/api/client"
import type { PageResponse } from "@/shared/hooks/use-paginated-list"
import type {
  Publication,
  PublicationDetail,
  PublicationInput,
} from "../api/publications"
import { EditPostPage } from "../pages/EditPostPage"
import { NewPostPage } from "../pages/NewPostPage"
import { PostDetailsPage } from "../pages/PostDetailsPage"
import { PostsPage } from "../pages/PostsPage"

vi.mock(import("@/shared/api/client"), async (importOriginal) => ({
  ...(await importOriginal()),
  apiRequest: vi.fn(),
}))
vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({ profile: { permission: { role: "GRANDE_CONSELHO" } } }),
}))

const postInput: PublicationInput = {
  title: "Orientações para a reunião",
  content: "Confira os materiais para a próxima reunião.",
  type: "GUIDANCE",
  bethelId: null,
  activityDate: null,
  audience: "ALL_BETHELS",
  targetBethelIds: [],
  targetUserIds: [],
  displayFrom: null,
  displayUntil: null,
}
const post: PublicationDetail = {
  ...postInput,
  targetBethelIds: [],
  targetUserIds: [],
  id: 42,
  authorId: 1,
  createdAt: "2026-12-01T12:00:00Z",
  updatedAt: "2026-12-01T12:00:00Z",
}
const listPath = "/api/publications"
const detailPath = "/api/publications/42"

beforeEach(() => {
  const stored = new Map([[detailPath, post]])

  vi.mocked(apiRequest).mockImplementation(async (path, options) => {
    const method = options?.method ?? "GET"
    const [resource] = path.split("?")

    if (method === "GET" && resource === listPath) {
      const content = [...stored.values()]
      const response: PageResponse<Publication> = {
        content,
        number: 0,
        size: 6,
        totalElements: content.length,
        totalPages: content.length ? 1 : 0,
      }
      return response
    }

    const existing = stored.get(resource)
    if (method === "GET" && existing) return existing

    if (
      (method === "POST" && resource === listPath) ||
      (method === "PUT" && existing)
    ) {
      const input = JSON.parse(String(options?.body)) as PublicationInput
      const saved: PublicationDetail = {
        ...post,
        ...input,
        id: existing?.id ?? 43,
        targetBethelIds: [],
        targetUserIds: [],
      }
      stored.set(`${listPath}/${saved.id}`, saved)
      return saved
    }

    if (method === "DELETE" && existing) {
      stored.delete(resource)
      return
    }

    throw new Error(`Requisição inesperada: ${method} ${path}`)
  })
})

function renderPosts(path = "/postagens") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/postagens" element={<PostsPage />} />
          <Route path="/postagens/novo" element={<NewPostPage />} />
          <Route path="/postagens/:id" element={<PostDetailsPage />} />
          <Route path="/postagens/:id/editar" element={<EditPostPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe("Postagens", () => {
  it.each(["BETHELS", "USERS"] as const)(
    "abre os detalhes sem destinatários quando o público é %s",
    async (audience) => {
      const response = { ...post, audience }
      delete response.targetBethelIds
      delete response.targetUserIds
      vi.mocked(apiRequest).mockResolvedValueOnce(response)

      renderPosts("/postagens/42")

      const details = within(
        await screen.findByRole("region", { name: post.title }),
      )
      expect(details.getByText(post.content)).toBeInTheDocument()
      expect(details.queryByText("Destinatários")).not.toBeInTheDocument()
    },
  )

  it("abre os detalhes de uma postagem pela listagem", async () => {
    const user = userEvent.setup()
    renderPosts()

    await user.click(
      await screen.findByRole("link", { name: `Ver postagem: ${post.title}` }),
    )

    const details = within(
      await screen.findByRole("region", { name: post.title }),
    )
    expect(details.getByText(post.content)).toBeInTheDocument()
    expect(details.getByText("Orientação")).toBeInTheDocument()
  })

  it("cadastra uma postagem e exibe seu conteúdo nos detalhes", async () => {
    const user = userEvent.setup()
    renderPosts()
    const input = {
      ...postInput,
      title: "Comunicado do conselho",
      content: "A próxima reunião será no sábado.",
      type: "ANNOUNCEMENT",
      displayFrom: "2026-12-01T09:00:00",
      displayUntil: "2026-12-07T18:00:00",
    }

    await user.click(screen.getByRole("link", { name: "Criar postagem" }))
    await user.type(
      screen.getByRole("textbox", { name: "Título" }),
      input.title,
    )
    await user.type(
      screen.getByRole("textbox", { name: "Descrição" }),
      input.content,
    )
    await user.click(screen.getByRole("combobox", { name: "Categoria" }))
    await user.click(await screen.findByRole("option", { name: "Comunicado" }))
    fireEvent.change(screen.getByLabelText(/Início da exibição/), {
      target: { value: "2026-12-01T09:00" },
    })
    fireEvent.change(screen.getByLabelText(/Fim da exibição/), {
      target: { value: "2026-12-07T18:00" },
    })
    await user.click(screen.getByRole("button", { name: "Cadastrar postagem" }))

    const details = within(
      await screen.findByRole("region", { name: input.title }),
    )
    expect(details.getByText(input.content)).toBeInTheDocument()
    expect(details.getByText("Comunicado")).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(listPath, {
      method: "POST",
      body: JSON.stringify(input),
    })
  })

  it("edita a postagem e exibe o título atualizado nos detalhes", async () => {
    const user = userEvent.setup()
    renderPosts("/postagens/42")
    const input = { ...postInput, title: "Orientações atualizadas" }

    await user.click(
      await screen.findByRole("link", { name: "Editar postagem" }),
    )
    const title = await screen.findByRole("textbox", { name: "Título" })
    expect(title).toHaveValue(post.title)
    await user.clear(title)
    await user.type(title, input.title)
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }))

    expect(
      await screen.findByRole("heading", { name: input.title }),
    ).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(detailPath, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  })

  it("exclui a postagem após confirmação e volta para a listagem vazia", async () => {
    const user = userEvent.setup()
    renderPosts("/postagens/42")

    await user.click(
      await screen.findByRole("button", { name: "Remover postagem" }),
    )
    const dialog = within(
      screen.getByRole("dialog", { name: "Excluir postagem?" }),
    )
    await user.click(dialog.getByRole("button", { name: "Excluir postagem" }))

    expect(
      await screen.findByText("Nenhuma postagem encontrada."),
    ).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(detailPath, { method: "DELETE" })
  })
})
