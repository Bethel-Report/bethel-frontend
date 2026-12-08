import { randomUUID } from "node:crypto"
import { expect, type Page } from "@playwright/test"
import { test } from "../helpers/fixtures"

test("formulários: criação, publicação, rascunho, envio e consulta de respostas", async ({
  admin,
  council,
  data,
}) => {
  test.setTimeout(150_000)
  const page = admin.page
  const answerPage = council.page
  const title = `Formulário E2E ${randomUUID()}`
  const text = `Atividade realizada ${randomUUID()}`
  const now = Date.now()
  const opening = new Date(now - 2 * 86_400_000).toISOString().slice(0, 10)
  const closing = new Date(now + 2 * 86_400_000).toISOString().slice(0, 10)
  let formId: number
  let reportId: number

  async function findForm(target: Page) {
    await target
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Formulários", exact: true })
      .click()
    await target
      .getByRole("textbox", {
        name: "Buscar formulários por título ou descrição",
      })
      .fill(title)
  }

  async function answerForm() {
    await findForm(answerPage)
    await answerPage
      .getByRole("table")
      .getByRole("link", { name: `Responder ${title}`, exact: true })
      .click()
    await expect(
      answerPage.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible()
  }

  await test.step("Grande Conselho cria o rascunho com campos obrigatórios", async () => {
    await findForm(page)
    await page
      .getByRole("link", { name: "Criar formulário", exact: true })
      .click()
    await page
      .getByRole("button", { name: "Salvar rascunho", exact: true })
      .click()
    await expect(
      page.getByText("Informe o título do formulário.", { exact: true }),
    ).toBeVisible()
    await page.getByRole("textbox", { name: "Título", exact: true }).fill(title)
    await page.getByLabel("Data de abertura").fill(opening)
    await page.getByLabel("Data de encerramento").fill(closing)
    await page
      .getByRole("textbox", { name: "Descrição", exact: true })
      .fill("Formulário reservado para E2E")
    await page
      .getByRole("textbox", { name: "Nome da seção", exact: true })
      .fill("Atividades")
    for (const [index, type, label] of [
      [0, "Texto", "Atividade realizada"],
      [1, "Número", "Quantidade de participantes"],
    ] as const) {
      await page
        .getByRole("button", { name: "Criar campo", exact: true })
        .click()
      await page.getByRole("menuitem", { name: type, exact: true }).click()
      await page
        .getByRole("textbox", { name: new RegExp(`^Campo ${index + 1} `) })
        .fill(label)
      await page
        .getByRole("checkbox", { name: "Campo obrigatório", exact: true })
        .nth(index)
        .check()
    }
    const created = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/forms" &&
        response.request().method() === "POST",
    )
    await page
      .getByRole("button", { name: "Salvar rascunho", exact: true })
      .click()
    const response = await created
    expect(response.status()).toBe(201)
    const form = await response.json()
    formId = form.id
    data.trackForm(formId)
    expect(form.status).toBe("DRAFT")
    await expect(page).toHaveURL(/\/formularios$/)
    await page
      .getByRole("textbox", {
        name: "Buscar formulários por título ou descrição",
      })
      .fill(title)
    const row = page
      .getByRole("table")
      .getByRole("row")
      .filter({ hasText: title })
    await expect(row).toContainText("Rascunho")
    await findForm(answerPage)
    await expect(
      answerPage
        .getByRole("table")
        .getByText("Nenhum formulário encontrado.", { exact: true }),
    ).toBeVisible()
    await row
      .getByRole("link", { name: `Visualizar ${title}`, exact: true })
      .click()
  })

  await test.step("Publicação libera o preenchimento para o Conselho de Bethel", async () => {
    await page
      .getByRole("button", { name: "Publicar formulário", exact: true })
      .click()
    const published = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === `/api/forms/${formId}/publish` &&
        response.request().method() === "PATCH",
    )
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Publicar formulário", exact: true })
      .click()
    expect((await published).status()).toBe(200)
    await expect(
      page.getByRole("region", { name: title, exact: true }),
    ).toContainText("Publicado")
    await expect(
      page.getByRole("link", { name: "Editar formulário", exact: true }),
    ).toHaveCount(0)
    await answerPage.reload()
    await expect(
      answerPage.getByRole("heading", { name: "Postagens", exact: true }),
    ).toBeVisible()
    await answerForm()
    await answerPage
      .getByRole("button", { name: "Enviar respostas", exact: true })
      .click()
    await expect(answerPage.getByRole("alert")).toHaveText(
      "Preencha o campo obrigatório.",
    )
    await expect(
      answerPage.getByRole("textbox", {
        name: "Atividade realizada",
        exact: true,
      }),
    ).toHaveAttribute("aria-invalid", "true")
  })

  await test.step("Rascunho parcial persiste e o envio exige todos os campos obrigatórios", async () => {
    await answerPage
      .getByRole("textbox", { name: "Atividade realizada", exact: true })
      .fill(text)
    const saved = answerPage.waitForResponse(
      (response) =>
        /\/api\/reports\/\d+\/answers$/.test(
          new URL(response.url()).pathname,
        ) && response.request().method() === "PUT",
    )
    await answerPage
      .getByRole("button", { name: "Salvar rascunho", exact: true })
      .click()
    const response = await saved
    expect(response.status()).toBe(200)
    const report = await response.json()
    reportId = report.id
    expect(report.status).toBe("DRAFT")
    await expect(
      answerPage.getByRole("button", { name: "Salvar rascunho", exact: true }),
    ).toBeDisabled()
    await answerPage.reload()
    await expect(
      answerPage.getByRole("heading", { name: "Postagens", exact: true }),
    ).toBeVisible()
    await answerForm()
    await expect(
      answerPage.getByRole("textbox", {
        name: "Atividade realizada",
        exact: true,
      }),
    ).toHaveValue(text)
    await answerPage
      .getByRole("button", { name: "Enviar respostas", exact: true })
      .click()
    await expect(
      answerPage.getByRole("spinbutton", {
        name: "Quantidade de participantes",
        exact: true,
      }),
    ).toHaveAttribute("aria-invalid", "true")
    await answerPage
      .getByRole("spinbutton", {
        name: "Quantidade de participantes",
        exact: true,
      })
      .fill("12")
    const submitted = answerPage.waitForResponse(
      (response) =>
        new URL(response.url()).pathname ===
          `/api/reports/${reportId}/submit` &&
        response.request().method() === "PATCH",
    )
    await answerPage
      .getByRole("button", { name: "Enviar respostas", exact: true })
      .click()
    const result = await submitted
    expect(result.status()).toBe(200)
    expect((await result.json()).status).toBe("SUBMITTED")
    await expect(answerPage.getByText("Enviado", { exact: true })).toBeVisible()
    await expect(
      answerPage.getByRole("textbox", {
        name: "Atividade realizada",
        exact: true,
      }),
    ).toBeDisabled()
    await expect(
      answerPage.getByRole("spinbutton", {
        name: "Quantidade de participantes",
        exact: true,
      }),
    ).toBeDisabled()
    await expect(
      answerPage.getByRole("button", { name: "Enviar respostas", exact: true }),
    ).toHaveCount(0)
  })

  await test.step("Grande Conselho consulta respostas e encerra o formulário", async () => {
    await page.reload()
    await expect(
      page.getByRole("heading", { name: "Visão geral", exact: true }),
    ).toBeVisible()
    await findForm(page)
    await page
      .getByRole("table")
      .getByRole("link", { name: `Visualizar ${title}`, exact: true })
      .click()
    const row = page
      .getByRole("table", { name: "Respostas dos bethéis" })
      .getByRole("row")
      .filter({ hasText: council.bethel.name })
    await row
      .getByRole("link", {
        name: `Ver respostas de ${council.bethel.name}`,
        exact: true,
      })
      .click()
    const answers = page.getByRole("region", {
      name: "Respostas do formulário",
      exact: true,
    })
    await expect(answers).toContainText(text)
    await expect(answers).toContainText("12")
    await expect(
      page.getByRole("heading", { name: council.bethel.name, exact: true }),
    ).toBeVisible()
    await page.getByRole("button", { name: "Voltar", exact: true }).click()
    await page
      .getByRole("button", { name: "Encerrar formulário", exact: true })
      .click()
    const closed = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === `/api/forms/${formId}/close` &&
        response.request().method() === "PATCH",
    )
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Encerrar formulário", exact: true })
      .click()
    expect((await closed).status()).toBe(200)
    await expect(
      page.getByRole("region", { name: title, exact: true }),
    ).toContainText("Encerrado")
    await answerPage.reload()
    await expect(
      answerPage.getByRole("heading", { name: "Postagens", exact: true }),
    ).toBeVisible()
    await findForm(answerPage)
    await expect(
      answerPage
        .getByRole("table")
        .getByText("Nenhum formulário encontrado.", { exact: true }),
    ).toBeVisible()
  })
})
