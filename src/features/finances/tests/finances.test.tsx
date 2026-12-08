import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { apiRequest } from "@/shared/api/client"
import type {
  Transaction,
  TransactionInput,
  TransactionPage,
} from "../api/transactions"
import { FinancesPage } from "../pages/FinancesPage"

vi.mock(import("@/shared/api/client"), async (importOriginal) => ({
  ...(await importOriginal()),
  apiRequest: vi.fn(),
}))
vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({ profile: { permission: { bethelId: 7 } } }),
}))

const listPath = "/api/bethels/7/transactions"
const detailPath = `${listPath}/42`
const existingInput: TransactionInput = {
  description: "Mensalidade",
  transactionDate: "2026-12-01",
  type: "RECEITA",
  amount: 50,
}
const existingTransaction: Transaction = {
  ...existingInput,
  id: 42,
  bethelId: 7,
  userId: 1,
  createdAt: "2026-12-01T12:00:00Z",
  updatedAt: "2026-12-01T12:00:00Z",
}

beforeEach(() => {
  let transactions = [existingTransaction]

  vi.mocked(apiRequest).mockImplementation(async (path, options) => {
    const method = options?.method ?? "GET"

    if (method === "GET" && path.startsWith(`${listPath}?`)) {
      const response: TransactionPage = {
        content: transactions,
        number: 0,
        size: 5,
        totalElements: transactions.length,
        totalPages: transactions.length ? 1 : 0,
        totalIncome: transactions.reduce(
          (total, item) => total + item.amount,
          0,
        ),
        totalExpenses: 0,
      }
      return response
    }

    if (method === "POST" && path === listPath) {
      const input = JSON.parse(String(options?.body)) as TransactionInput
      const created = { ...existingTransaction, ...input, id: 43 }
      transactions = [...transactions, created]
      return created
    }

    const existing = transactions.find(({ id }) => id === 42)
    if (path === detailPath && existing) {
      if (method === "GET") return existing

      if (method === "PUT") {
        const input = JSON.parse(String(options?.body)) as TransactionInput
        const updated = { ...existing, ...input }
        transactions = transactions.map((item) =>
          item.id === updated.id ? updated : item,
        )
        return updated
      }

      if (method === "DELETE") {
        transactions = transactions.filter(({ id }) => id !== existing.id)
        return
      }
    }

    throw new Error(`Requisição inesperada: ${method} ${path}`)
  })
})

function renderFinances() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={client}>
      <FinancesPage />
    </QueryClientProvider>,
  )

  return within(screen.getByRole("table"))
}

describe("Página de finanças", () => {
  it("cadastra uma movimentação e a exibe na tabela", async () => {
    const user = userEvent.setup()
    const table = renderFinances()
    const input: TransactionInput = {
      description: "Doação",
      transactionDate: "2026-12-02",
      type: "RECEITA",
      amount: 125.5,
    }

    await user.click(screen.getByRole("button", { name: "Criar movimentação" }))
    const dialog = within(
      screen.getByRole("dialog", { name: "Criar movimentação" }),
    )
    await user.type(
      dialog.getByRole("textbox", { name: /Descrição/ }),
      input.description,
    )
    fireEvent.change(dialog.getByLabelText(/Data da movimentação/), {
      target: { value: input.transactionDate },
    })
    await user.click(dialog.getByRole("combobox", { name: /Tipo/ }))
    await user.click(await screen.findByRole("option", { name: "Receita" }))
    await user.type(dialog.getByRole("textbox", { name: /Valor/ }), "125,50")
    await user.click(
      dialog.getByRole("button", { name: "Cadastrar movimentação" }),
    )

    expect(apiRequest).toHaveBeenCalledWith(listPath, {
      method: "POST",
      body: JSON.stringify(input),
    })
    expect(
      await table.findByRole("row", { name: /Doação.*Receita.*125,50/ }),
    ).toBeInTheDocument()
  })

  it("carrega a movimentação para edição e exibe os dados atualizados", async () => {
    const user = userEvent.setup()
    const table = renderFinances()
    const input = {
      ...existingInput,
      description: "Mensalidade de dezembro",
      amount: 75,
    }

    await user.click(
      await table.findByRole("button", { name: "Editar Mensalidade" }),
    )
    const dialog = within(
      screen.getByRole("dialog", { name: "Editar movimentação" }),
    )
    const description = await dialog.findByRole("textbox", {
      name: /Descrição/,
    })
    const amount = dialog.getByRole("textbox", { name: /Valor/ })
    expect(description).toHaveValue(existingInput.description)
    expect(amount).toHaveValue("50,00")

    await user.clear(description)
    await user.type(description, input.description)
    await user.clear(amount)
    await user.type(amount, "75,00")
    await user.click(dialog.getByRole("button", { name: "Salvar alterações" }))

    expect(apiRequest).toHaveBeenCalledWith(detailPath, {
      method: "PUT",
      body: JSON.stringify(input),
    })
    expect(
      await table.findByRole("row", { name: /Mensalidade de dezembro.*75,00/ }),
    ).toBeInTheDocument()
    expect(
      table.queryByRole("cell", { name: "Mensalidade" }),
    ).not.toBeInTheDocument()
  })

  it("remove a movimentação após confirmar e exibe a tabela vazia", async () => {
    const user = userEvent.setup()
    const table = renderFinances()

    await user.click(
      await table.findByRole("button", { name: "Remover Mensalidade" }),
    )
    const dialog = within(
      screen.getByRole("dialog", { name: "Remover movimentação?" }),
    )
    await user.click(
      dialog.getByRole("button", { name: "Remover movimentação" }),
    )

    expect(apiRequest).toHaveBeenCalledWith(detailPath, { method: "DELETE" })
    expect(
      await table.findByText("Nenhuma movimentação encontrada."),
    ).toBeInTheDocument()
    expect(
      table.queryByRole("cell", { name: "Mensalidade" }),
    ).not.toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    )
  })
})
