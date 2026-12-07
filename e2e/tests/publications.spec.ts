import { randomUUID } from "node:crypto"
import { expect, type Page } from "@playwright/test"
import { test } from "../helpers/fixtures"

test.setTimeout(150_000)

test("publicações: criação, edição, anexos, visibilidade e exclusão", async ({
  admin,
  council,
  member,
  data,
}) => {
  const page = admin.page
  const title = `Publicação E2E ${randomUUID()}`
  const content = `Orientação exclusiva ${randomUUID()}`
  const updatedContent = `${content} atualizada`
  const filename = `anexo-${randomUUID()}.png`
  const bytes = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
    "base64",
  )
  let publicationId: number
  let attachmentId: number

  async function findPublication(target: Page) {
    await target
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Postagens", exact: true })
      .click()
    const listed = target.waitForResponse((response) => {
      const url = new URL(response.url())
      return (
        url.pathname === "/api/publications" &&
        url.searchParams.get("title") === title &&
        response.request().method() === "GET"
      )
    })
    await target
      .getByRole("textbox", { name: "Buscar postagens por título" })
      .fill(title)
    expect((await listed).status()).toBe(200)
  }

  await test.step("Grande Conselho cria orientação para um Bethel específico", async () => {
    await findPublication(page)
    await page
      .getByRole("link", { name: "Criar postagem", exact: true })
      .click()
    await page
      .getByRole("button", { name: "Cadastrar postagem", exact: true })
      .click()
    await expect(
      page.getByText("Informe o título.", { exact: true }),
    ).toBeVisible()
    await expect(
      page.getByText("Informe o conteúdo.", { exact: true }),
    ).toBeVisible()
    await page.getByRole("textbox", { name: "Título", exact: true }).fill(title)
    await page
      .getByRole("textbox", { name: "Descrição", exact: true })
      .fill(content)
    await page.getByRole("combobox", { name: "Público", exact: true }).click()
    await page
      .getByRole("option", { name: "Bethéis selecionados", exact: true })
      .click()
    await page
      .getByRole("button", { name: "Selecionar bethéis", exact: true })
      .click()
    await page
      .getByRole("combobox", { name: "Buscar Bethel por nome", exact: true })
      .fill(council.bethel.name)
    await page
      .getByRole("option", { name: council.bethel.name, exact: true })
      .click()
    const created = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/publications" &&
        response.request().method() === "POST",
    )
    await page
      .getByRole("button", { name: "Cadastrar postagem", exact: true })
      .click()
    const response = await created
    expect(response.status()).toBe(201)
    const publication = await response.json()
    publicationId = publication.id
    data.trackPublication(publicationId)
    expect(publication.audience).toBe("BETHELS")
    expect(publication.type).toBe("GUIDANCE")
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole("list", { name: "Destinatários", exact: true }),
    ).toContainText(council.bethel.name)
  })

  await test.step("Edição e envio de anexo persistem no back-end e no armazenamento real", async () => {
    await page
      .getByRole("link", { name: "Editar postagem", exact: true })
      .click()
    await page
      .getByRole("textbox", { name: "Descrição", exact: true })
      .fill(updatedContent)
    const updated = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname ===
          `/api/publications/${publicationId}` &&
        response.request().method() === "PUT",
    )
    await page
      .getByRole("button", { name: "Salvar alterações", exact: true })
      .click()
    expect((await updated).status()).toBe(200)
    await expect(page.getByText(updatedContent, { exact: true })).toBeVisible()
    await page.getByRole("button", { name: "Anexos", exact: true }).click()
    await page
      .getByLabel("Selecionar anexo", { exact: true })
      .setInputFiles({ name: filename, mimeType: "image/png", buffer: bytes })
    const uploaded = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname ===
          `/api/publications/${publicationId}/attachments` &&
        response.request().method() === "POST",
    )
    await page
      .getByRole("button", { name: "Enviar anexo", exact: true })
      .click()
    const response = await uploaded
    expect(response.status()).toBe(201)
    attachmentId = (await response.json()).id
    await expect(
      page.getByRole("button", { name: `Baixar ${filename}`, exact: true }),
    ).toBeVisible()
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Fechar", exact: true })
      .click()
  })

  await test.step("Destinatário consulta o conteúdo atualizado e baixa o mesmo arquivo", async () => {
    await council.page.reload()
    await expect(
      council.page.getByRole("heading", { name: "Postagens", exact: true }),
    ).toBeVisible()
    await findPublication(council.page)
    await council.page
      .getByRole("link", { name: `Ver postagem: ${title}`, exact: true })
      .click()
    await expect(
      council.page.getByText(updatedContent, { exact: true }),
    ).toBeVisible()
    await expect(
      council.page.getByRole("link", { name: "Editar postagem", exact: true }),
    ).toHaveCount(0)
    await expect(
      council.page.getByRole("button", {
        name: "Remover postagem",
        exact: true,
      }),
    ).toHaveCount(0)
    await council.page
      .getByRole("button", { name: "Anexos", exact: true })
      .click()
    const downloaded = council.page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname ===
          `/api/publications/${publicationId}/attachments/${attachmentId}` &&
        response.request().method() === "GET",
    )
    const downloadEvent = council.page.waitForEvent("download")
    await council.page
      .getByRole("button", { name: `Baixar ${filename}`, exact: true })
      .click()
    const response = await downloaded
    expect(response.status()).toBe(200)
    expect(await response.body()).toEqual(bytes)
    const download = await downloadEvent
    expect(download.suggestedFilename()).toBe(filename)
    expect(await download.failure()).toBeNull()
  })

  await test.step("Outro Bethel não encontra a postagem nem acessa conteúdo ou anexos", async () => {
    await member.page.reload()
    await expect(
      member.page.getByRole("heading", { name: "Postagens", exact: true }),
    ).toBeVisible()
    await findPublication(member.page)
    await expect(
      member.page.getByText("Nenhuma postagem encontrada.", { exact: true }),
    ).toBeVisible()
    const headers = { Authorization: `Bearer ${member.account.token}` }
    for (const path of [
      `/api/publications/${publicationId}`,
      `/api/publications/${publicationId}?management=true`,
      `/api/publications/${publicationId}/attachments/${attachmentId}`,
    ]) {
      const response = await admin.request.get(path, { headers })
      expect(response.status()).toBe(403)
    }
    const denied = await admin.request.delete(
      `/api/publications/${publicationId}`,
      { headers },
    )
    expect(denied.status()).toBe(403)
    const preserved = await admin.request.get(
      `/api/publications/${publicationId}?management=true`,
    )
    expect(preserved.status()).toBe(200)
    expect((await preserved.json()).content).toBe(updatedContent)
  })

  await test.step("Exclusão remove a postagem e os registros de anexos", async () => {
    await page
      .getByRole("button", { name: "Remover postagem", exact: true })
      .click()
    const deleted = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname ===
          `/api/publications/${publicationId}` &&
        response.request().method() === "DELETE",
    )
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Excluir postagem", exact: true })
      .click()
    expect((await deleted).status()).toBe(204)
    await expect(page).toHaveURL(/\/postagens\?management=true$/)
    for (const path of [
      `/api/publications/${publicationId}?management=true`,
      `/api/publications/${publicationId}/attachments/${attachmentId}?management=true`,
    ]) {
      const response = await admin.request.get(path)
      expect(response.status()).toBe(404)
    }
    await council.page.reload()
    await expect(
      council.page.getByRole("heading", { name: "Postagens", exact: true }),
    ).toBeVisible()
    await findPublication(council.page)
    await expect(
      council.page.getByText("Nenhuma postagem encontrada.", { exact: true }),
    ).toBeVisible()
  })
})
