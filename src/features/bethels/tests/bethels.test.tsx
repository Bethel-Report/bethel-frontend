import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Role } from "@/features/auth/types"
import { apiRequest } from "@/shared/api/client"
import type { PageResponse } from "@/shared/hooks/use-paginated-list"
import type { Bethel, BethelInput } from "../api/bethels"
import { BethelDetailsPage } from "../pages/BethelDetailsPage"
import { BethelsPage } from "../pages/BethelsPage"
import { EditBethelPage } from "../pages/EditBethelPage"
import { NewBethelPage } from "../pages/NewBethelPage"

vi.mock(import("@/shared/api/client"), async (importOriginal) => ({
  ...(await importOriginal()),
  apiRequest: vi.fn(),
}))
const { useAuth } = vi.hoisted(() => ({ useAuth: vi.fn() }))
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth }))

function mockPermission(role: Role, bethelId: number | null = null) {
  useAuth.mockReturnValue({ profile: { permission: { role, bethelId } } })
}

const bethelInput: BethelInput = {
  number: 7,
  name: "Bethel Aurora",
  foundationDate: "2020-08-12",
  city: "Fortaleza",
  address: "Rua das Flores, 10",
  email: "aurora@example.com",
  sponsoringLodge: "Loja Luz do Ceará",
}
const bethel: Bethel = { ...bethelInput, id: 7, active: true }
const listPath = "/api/bethels"
const detailPath = "/api/bethels/7"

beforeEach(() => {
  vi.mocked(apiRequest).mockClear()
  mockPermission("GRANDE_CONSELHO")
  const stored = new Map([[detailPath, bethel]])

  vi.mocked(apiRequest).mockImplementation(async (path, options) => {
    const method = options?.method ?? "GET"

    if (method === "GET" && path.startsWith(`${listPath}?`)) {
      const content = [...stored.values()]
      const response: PageResponse<Bethel> = {
        content,
        number: 0,
        size: 6,
        totalElements: content.length,
        totalPages: 1,
      }
      return response
    }

    if (method === "GET" && path.startsWith("/api/publications?")) {
      return {
        content: [],
        number: 0,
        size: 5,
        totalElements: 0,
        totalPages: 0,
      }
    }

    if (method === "POST" && path === `${detailPath}/report-generations`) {
      return { id: 42, status: "PENDING" }
    }

    if (method === "POST" && path === listPath) {
      const input = JSON.parse(String(options?.body)) as BethelInput
      const created = { ...input, id: 8, active: true }
      stored.set(`${listPath}/8`, created)
      return created
    }

    const existing = stored.get(path)
    if (method === "GET" && existing) return existing

    if (method === "PUT" && existing) {
      const input = JSON.parse(String(options?.body)) as BethelInput
      const updated = { ...existing, ...input }
      stored.set(path, updated)
      return updated
    }

    const currentBethel = stored.get(detailPath)
    if (
      currentBethel &&
      method === "PATCH" &&
      (path === `${detailPath}/deactivate` || path === `${detailPath}/activate`)
    ) {
      const updated = {
        ...currentBethel,
        active: path.endsWith("/activate"),
      }
      stored.set(detailPath, updated)
      return updated
    }

    throw new Error(`Requisição inesperada: ${method} ${path}`)
  })
})

function renderBethels(path = "/betheis") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/betheis" element={<BethelsPage />} />
          <Route path="/betheis/novo" element={<NewBethelPage />} />
          <Route path="/betheis/:id" element={<BethelDetailsPage />} />
          <Route path="/betheis/:id/editar" element={<EditBethelPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe("Bethéis", () => {
  it("abre os detalhes de um Bethel pela listagem", async () => {
    const user = userEvent.setup()
    renderBethels()

    await user.click(
      await screen.findByRole("link", {
        name: "Ver detalhes de Bethel Aurora",
      }),
    )

    const details = within(
      await screen.findByRole("region", { name: bethel.name }),
    )
    expect(details.getByText(bethel.email)).toBeInTheDocument()
    expect(details.getByText(bethel.sponsoringLodge)).toBeInTheDocument()
  })

  it("cadastra um Bethel e abre seus detalhes", async () => {
    const user = userEvent.setup()
    renderBethels()
    const input = {
      ...bethelInput,
      number: 8,
      name: "Bethel Horizonte",
      email: "horizonte@example.com",
    }

    await user.click(screen.getByRole("link", { name: "Criar Bethel" }))
    await user.type(
      screen.getByRole("spinbutton", { name: "Número cadastral" }),
      String(input.number),
    )
    await user.type(
      screen.getByRole("textbox", { name: "Nome do Bethel" }),
      input.name,
    )
    fireEvent.change(screen.getByLabelText(/Data de fundação/), {
      target: { value: input.foundationDate },
    })
    await user.type(screen.getByRole("textbox", { name: "Cidade" }), input.city)
    await user.type(
      screen.getByRole("textbox", { name: "Endereço" }),
      input.address,
    )
    await user.type(
      screen.getByRole("textbox", { name: "E-mail" }),
      input.email,
    )
    await user.type(
      screen.getByRole("textbox", { name: "Loja patrocinadora" }),
      input.sponsoringLodge,
    )
    await user.click(screen.getByRole("button", { name: "Cadastrar bethel" }))

    const details = within(
      await screen.findByRole("region", { name: input.name }),
    )
    expect(details.getByText(input.email)).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(listPath, {
      method: "POST",
      body: JSON.stringify(input),
    })
  })

  it("edita o Bethel e exibe o nome atualizado nos detalhes", async () => {
    const user = userEvent.setup()
    renderBethels("/betheis/7")
    const input = { ...bethelInput, name: "Bethel Aurora do Ceará" }

    await user.click(await screen.findByRole("link", { name: "Editar bethel" }))
    const name = await screen.findByRole("textbox", { name: "Nome do Bethel" })
    expect(name).toHaveValue(bethel.name)
    await user.clear(name)
    await user.type(name, input.name)
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }))

    expect(
      await screen.findByRole("heading", { name: input.name }),
    ).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(detailPath, {
      method: "PUT",
      body: JSON.stringify(input),
    })
  })

  it("valida o período e envia o POST com as opções escolhidas", async () => {
    const user = userEvent.setup()
    renderBethels("/betheis/7")
    await user.click(
      await screen.findByRole("button", { name: "Exportar relatório" }),
    )

    const dialog = screen.getByRole("dialog")
    const fields = within(dialog)
    await user.click(
      fields.getByRole("combobox", { name: "Tipo de relatório" }),
    )
    await user.click(screen.getByRole("option", { name: "Financeiro" }))
    await user.click(fields.getByRole("combobox", { name: "Formato" }))
    await user.click(screen.getByRole("option", { name: "Excel (XLSX)" }))

    fireEvent.change(fields.getByLabelText("Data inicial"), {
      target: { value: "2026-11-01" },
    })
    fireEvent.change(fields.getByLabelText("Data final"), {
      target: { value: "2026-10-31" },
    })
    await user.click(
      fields.getByRole("button", { name: "Solicitar relatório" }),
    )
    expect(
      await fields.findByText(
        "A data final deve ser igual ou posterior à data inicial.",
      ),
    ).toBeInTheDocument()
    const path = `${detailPath}/report-generations`
    expect(apiRequest).not.toHaveBeenCalledWith(path, expect.anything())

    fireEvent.change(fields.getByLabelText("Data final"), {
      target: { value: "2026-11-30" },
    })
    await user.click(
      fields.getByRole("button", { name: "Solicitar relatório" }),
    )
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(apiRequest).toHaveBeenCalledWith(path, {
      method: "POST",
      body: JSON.stringify({
        type: "FINANCEIRO",
        format: "XLSX",
        periodStart: "2026-11-01",
        periodEnd: "2026-11-30",
      }),
    })
  })

  it("desativa e reativa o Bethel após confirmação", async () => {
    const user = userEvent.setup()
    renderBethels("/betheis/7")
    const details = within(
      await screen.findByRole("region", { name: bethel.name }),
    )

    await user.click(details.getByRole("button", { name: "Desativar bethel" }))
    const deactivate = within(
      screen.getByRole("dialog", { name: "Desativar bethel?" }),
    )
    await user.click(deactivate.getByRole("button", { name: "Desativar" }))

    expect(await details.findByText("Inativo")).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(`${detailPath}/deactivate`, {
      method: "PATCH",
    })

    await user.click(
      await details.findByRole("button", { name: "Reativar bethel" }),
    )
    const activate = within(
      screen.getByRole("dialog", { name: "Reativar bethel?" }),
    )
    await user.click(activate.getByRole("button", { name: "Reativar" }))

    expect(await details.findByText("Ativo")).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(`${detailPath}/activate`, {
      method: "PATCH",
    })
  })
})
