import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router"
import { describe, expect, it, vi } from "vitest"
import type { Role } from "@/features/auth/types"
import { ApiError, apiRequest } from "@/shared/api/client"
import type { PageResponse } from "@/shared/hooks/use-paginated-list"
import type { PublishedFormDetails } from "../api/published-forms"
import type {
  CreateFormInput,
  FormDetails,
  FormFieldDetails,
} from "../api/queries"
import type { AnswerChange, FormReport } from "../api/reports"
import { AnswerFormPage } from "../pages/AnswerFormPage"
import { EditFormStructurePage } from "../pages/EditFormStructurePage"
import { FormDetailsPage } from "../pages/FormDetailsPage"
import { FormsIndexPage } from "../pages/FormsIndexPage"
import { NewFormPage } from "../pages/NewFormPage"
import { ReportDetailsPage } from "../pages/ReportDetailsPage"

const auth = vi.hoisted(() => ({
  useAuth: vi.fn(),
}))
vi.mock("@/features/auth/hooks/useAuth", () => auth)
vi.mock(import("@/shared/api/client"), async (importOriginal) => ({
  ...(await importOriginal()),
  apiRequest: vi.fn(),
}))

const field: FormFieldDetails = {
  id: 5,
  label: "Atividades realizadas",
  type: "TEXT",
  required: true,
  section: null,
  displayOrder: 1,
  options: null,
  key: null,
  validationRules: null,
}
const draft: FormDetails = {
  id: 42,
  name: "Relatório mensal",
  description: "Informe as atividades do Bethel.",
  status: "DRAFT",
  referenceYear: 2026,
  openingDate: "2026-12-01",
  closingDate: "2026-12-31",
  version: 1,
  createdAt: "2026-12-01T12:00:00Z",
  updatedAt: "2026-12-01T12:00:00Z",
  fields: [field],
}
const reportDraft: FormReport = {
  id: 24,
  formId: draft.id,
  bethelName: "Bethel Aurora",
  status: "DRAFT",
  submittedAt: null,
  answers: [],
}
const submittedAt = "2026-12-02T12:00:00Z"
const finalAnswer = "Visita a uma instituição local."
const answerDetails = {
  id: 1,
  fieldId: field.id,
  fieldLabel: field.label,
  fieldType: field.type,
}
const formsPath = "/api/forms"
const formPath = "/api/forms/42"
const reportsPath = "/api/reports"
const reportPath = "/api/reports/24"

function page<T>(content: T[]): PageResponse<T> {
  return {
    content,
    number: 0,
    size: 5,
    totalElements: content.length,
    totalPages: content.length ? 1 : 0,
  }
}

function renderForms({
  role = "GRANDE_CONSELHO",
  formStatus = "DRAFT",
  report: initialReport = null,
}: {
  role?: Role
  formStatus?: FormDetails["status"]
  report?: FormReport | null
} = {}) {
  auth.useAuth.mockReturnValue({
    profile: {
      id: 1,
      permission: { role, bethelId: role === "CONSELHO_DE_BETHEL" ? 7 : null },
    },
  })

  let form: FormDetails = { ...draft, status: formStatus }
  let created: FormDetails | undefined
  let report = initialReport
  const published: PublishedFormDetails = {
    form: {
      id: draft.id,
      name: draft.name,
      description: draft.description,
      referenceYear: draft.referenceYear,
      openingDate: draft.openingDate,
      closingDate: draft.closingDate,
      openForResponses: formStatus === "PUBLISHED",
    },
    fields: draft.fields,
  }

  vi.mocked(apiRequest).mockImplementation(async (path, options) => {
    const method = options?.method ?? "GET"

    if (method === "GET" && path.startsWith(`${formsPath}?`)) {
      return page(created ? [form, created] : [form])
    }
    if (method === "GET" && path.startsWith(`${formsPath}/published?`)) {
      return page([published.form])
    }
    if (method === "GET" && path === `${formsPath}/published/42`)
      return published
    if (method === "GET" && path === formPath) return form

    if (
      (method === "POST" && path === formsPath) ||
      (method === "PUT" && path === formPath)
    ) {
      const input = JSON.parse(String(options?.body)) as CreateFormInput
      const saved: FormDetails = {
        ...form,
        ...input,
        id: method === "POST" ? 43 : form.id,
        fields: input.fields.map((item, index) => ({
          ...item,
          id: field.id + index,
          options: item.options ?? null,
          key: item.key ?? null,
          validationRules: item.validationRules ?? null,
        })),
      }
      if (method === "POST") created = saved
      else form = saved
      return saved
    }

    if (method === "PATCH" && path === `${formPath}/publish`) {
      form = { ...form, status: "PUBLISHED" }
      return form
    }
    if (method === "PATCH" && path === `${formPath}/close`) {
      form = { ...form, status: "CLOSED" }
      return form
    }

    if (method === "GET" && path === reportsPath) return report ? [report] : []
    if (method === "GET" && path === reportPath && report) {
      return { ...report, formName: form.name }
    }
    if (method === "POST" && path === reportsPath) {
      if (report) throw new ApiError(409, "A resposta já existe.")
      report = reportDraft
      return report
    }
    if (method === "PUT" && path === `${reportPath}/answers` && report) {
      const { answers } = JSON.parse(String(options?.body)) as {
        answers: AnswerChange[]
      }
      report = {
        ...report,
        answers: answers.map((answer) => ({ ...answerDetails, ...answer })),
      }
      return report
    }
    if (method === "PATCH" && path === `${reportPath}/submit` && report) {
      report = { ...report, status: "SUBMITTED", submittedAt }
      return report
    }

    throw new Error(`Requisição inesperada: ${method} ${path}`)
  })

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/formularios"]}>
        <Routes>
          <Route path="/formularios" element={<FormsIndexPage />} />
          <Route path="/formularios/novo" element={<NewFormPage />} />
          <Route path="/formularios/:id" element={<FormDetailsPage />} />
          <Route
            path="/formularios/:id/estrutura"
            element={<EditFormStructurePage />}
          />
          <Route
            path="/formularios/:id/responder"
            element={<AnswerFormPage />}
          />
          <Route
            path="/formularios/:id/respostas/:reportId"
            element={<ReportDetailsPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function openListedForm(
  user: ReturnType<typeof userEvent.setup>,
  action: "Visualizar" | "Responder",
) {
  const table = within(await screen.findByRole("table"))
  await user.click(
    await table.findByRole("link", { name: `${action} ${draft.name}` }),
  )
}

describe("Formulários do Grande Conselho", () => {
  it("cria um rascunho com um campo de texto e o exibe na listagem", async () => {
    const user = userEvent.setup()
    renderForms()

    await user.click(screen.getByRole("link", { name: "Criar formulário" }))
    await user.type(
      screen.getByRole("textbox", { name: "Título" }),
      "Relatório de visitas",
    )
    await user.click(screen.getByRole("button", { name: "Criar campo" }))
    await user.click(await screen.findByRole("menuitem", { name: "Texto" }))
    await user.type(
      screen.getByPlaceholderText("Digite o nome do campo"),
      field.label,
    )
    await user.click(
      screen.getByRole("checkbox", { name: "Campo obrigatório" }),
    )
    await user.click(screen.getByRole("button", { name: "Salvar rascunho" }))

    const table = within(await screen.findByRole("table"))
    expect(
      await table.findByRole("row", { name: /Relatório de visitas.*Rascunho/ }),
    ).toBeInTheDocument()
    const request = vi
      .mocked(apiRequest)
      .mock.calls.find(
        ([path, options]) => path === formsPath && options?.method === "POST",
      )
    expect(JSON.parse(String(request?.[1]?.body))).toMatchObject({
      name: "Relatório de visitas",
      fields: [{ label: field.label, type: "TEXT", required: true }],
    })
  })

  it("edita o rascunho e exibe o título atualizado", async () => {
    const user = userEvent.setup()
    renderForms()
    await openListedForm(user, "Visualizar")

    await user.click(
      await screen.findByRole("link", { name: "Editar formulário" }),
    )
    const title = await screen.findByRole("textbox", { name: "Título" })
    expect(title).toHaveValue(draft.name)
    await user.clear(title)
    const updatedName = "Relatório mensal de atividades"
    await user.type(title, updatedName)
    await user.click(screen.getByRole("button", { name: "Salvar rascunho" }))
    expect(
      await screen.findByRole("heading", { name: updatedName }),
    ).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(
      formPath,
      expect.objectContaining({ method: "PUT" }),
    )
  })

  it("publica o formulário após confirmação", async () => {
    const user = userEvent.setup()
    renderForms()
    await openListedForm(user, "Visualizar")
    const details = within(
      await screen.findByRole("region", { name: draft.name }),
    )

    await user.click(
      details.getByRole("button", { name: "Publicar formulário" }),
    )
    const publish = within(
      screen.getByRole("dialog", { name: "Publicar formulário" }),
    )
    await user.click(
      publish.getByRole("button", { name: "Publicar formulário" }),
    )
    expect(await details.findByText("Publicado")).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(`${formPath}/publish`, {
      method: "PATCH",
    })
  })

  it("encerra o formulário publicado após confirmação", async () => {
    const user = userEvent.setup()
    renderForms({ formStatus: "PUBLISHED" })
    await openListedForm(user, "Visualizar")
    const details = within(
      await screen.findByRole("region", { name: draft.name }),
    )

    await user.click(
      details.getByRole("button", { name: "Encerrar formulário" }),
    )
    const close = within(
      screen.getByRole("dialog", { name: "Encerrar formulário" }),
    )
    await user.click(close.getByRole("button", { name: "Encerrar formulário" }))
    expect(await details.findByText("Encerrado")).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(`${formPath}/close`, {
      method: "PATCH",
    })
  })

  it("abre a resposta enviada pelo Bethel e exibe o conteúdo", async () => {
    const user = userEvent.setup()
    renderForms({
      formStatus: "PUBLISHED",
      report: {
        ...reportDraft,
        status: "SUBMITTED",
        submittedAt,
        answers: [{ ...answerDetails, value: finalAnswer }],
      },
    })
    await openListedForm(user, "Visualizar")

    const responses = within(
      await screen.findByRole("table", { name: "Respostas dos bethéis" }),
    )
    await user.click(
      await responses.findByRole("link", {
        name: "Ver respostas de Bethel Aurora",
      }),
    )

    expect(
      await screen.findByRole("heading", { name: "Bethel Aurora" }),
    ).toBeInTheDocument()
    const answers = within(
      screen.getByRole("region", { name: "Respostas do formulário" }),
    )
    expect(answers.getByText(field.label)).toBeInTheDocument()
    expect(answers.getByText(finalAnswer)).toBeInTheDocument()
  })
})

describe("Respostas do Conselho de Bethel", () => {
  const firstAnswer = "Visita planejada."
  const savedDraft: FormReport = {
    ...reportDraft,
    answers: [{ ...answerDetails, value: firstAnswer }],
  }

  it("exige o preenchimento do campo obrigatório para enviar", async () => {
    const user = userEvent.setup()
    renderForms({ role: "CONSELHO_DE_BETHEL", formStatus: "PUBLISHED" })
    await openListedForm(user, "Responder")

    const answer = await screen.findByRole("textbox", { name: field.label })
    await user.click(screen.getByRole("button", { name: "Enviar respostas" }))
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Preencha o campo obrigatório.",
    )
    expect(answer).toHaveFocus()
  })

  it("salva uma resposta como rascunho", async () => {
    const user = userEvent.setup()
    renderForms({ role: "CONSELHO_DE_BETHEL", formStatus: "PUBLISHED" })
    await openListedForm(user, "Responder")

    const answer = await screen.findByRole("textbox", { name: field.label })
    await user.type(answer, firstAnswer)
    await user.click(screen.getByRole("button", { name: "Salvar rascunho" }))
    expect(await screen.findByText("Rascunho")).toBeInTheDocument()
    expect(apiRequest).toHaveBeenCalledWith(reportsPath, {
      method: "POST",
      body: JSON.stringify({ formId: draft.id }),
    })
    expect(apiRequest).toHaveBeenCalledWith(`${reportPath}/answers`, {
      method: "PUT",
      body: JSON.stringify({
        answers: [{ fieldId: field.id, value: firstAnswer }],
      }),
    })
  })

  it("retoma o rascunho com a resposta salva disponível para edição", async () => {
    const user = userEvent.setup()
    renderForms({
      role: "CONSELHO_DE_BETHEL",
      formStatus: "PUBLISHED",
      report: savedDraft,
    })
    await openListedForm(user, "Responder")

    const saved = await screen.findByRole("textbox", { name: field.label })
    expect(saved).toHaveValue(firstAnswer)
    expect(saved).toBeEnabled()
    expect(screen.getByText("Rascunho")).toBeInTheDocument()
  })

  it("envia a resposta e bloqueia a edição", async () => {
    const user = userEvent.setup()
    renderForms({
      role: "CONSELHO_DE_BETHEL",
      formStatus: "PUBLISHED",
      report: savedDraft,
    })
    await openListedForm(user, "Responder")

    const saved = await screen.findByRole("textbox", { name: field.label })
    await user.clear(saved)
    await user.type(saved, finalAnswer)
    await user.click(screen.getByRole("button", { name: "Enviar respostas" }))

    expect(await screen.findByText("Enviado")).toBeInTheDocument()
    expect(saved).toHaveValue(finalAnswer)
    expect(saved).toBeDisabled()
    expect(apiRequest).toHaveBeenCalledWith(`${reportPath}/answers`, {
      method: "PUT",
      body: JSON.stringify({
        answers: [{ fieldId: field.id, value: finalAnswer }],
      }),
    })
    expect(apiRequest).toHaveBeenCalledWith(`${reportPath}/submit`, {
      method: "PATCH",
    })
  })
})
