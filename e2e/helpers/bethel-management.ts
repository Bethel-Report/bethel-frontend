import { expect, test, type Page } from "@playwright/test"

type Bethel = {
  id: number
  number: number
  name: string
  foundationDate: string
  city: string
  address: string
  email: string
  sponsoringLodge: string
}

export async function manageBethels(
  page: Page,
  memberPage: Page,
  registerBethel: (id: number) => void,
) {
  const suffix = Date.now()
  const input = {
    number: 1_000_000_000 + (suffix % 1_000_000_000),
    name: `Bethel E2E Isolamento ${suffix}`,
    foundationDate: "2020-01-01",
    city: "Fortaleza",
    address: "Rua Bethéis E2E, 1",
    email: `bethel.${suffix}@example.com`,
    sponsoringLodge: "Loja E2E Isolamento",
  }
  let bethel: Bethel

  async function openList() {
    await page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Bethéis", exact: true })
      .click()
  }

  async function openDetails() {
    await openList()
    await page
      .getByRole("textbox", { name: "Buscar bethéis por nome" })
      .fill(input.name)
    await page
      .getByRole("link", { name: `Ver detalhes de ${input.name}`, exact: true })
      .click()
    await expect(
      page.getByRole("heading", { name: input.name, exact: true }),
    ).toBeVisible()
  }

  async function fillForm() {
    await page.getByLabel("Número cadastral").fill(String(input.number))
    await page.getByLabel("Nome do Bethel").fill(input.name)
    await page.getByLabel("Data de fundação").fill(input.foundationDate)
    await page
      .getByRole("textbox", { name: "Cidade", exact: true })
      .fill(input.city)
    await page
      .getByRole("textbox", { name: "Endereço", exact: true })
      .fill(input.address)
    await page
      .getByRole("textbox", { name: "E-mail", exact: true })
      .fill(input.email)
    await page.getByLabel("Loja patrocinadora").fill(input.sponsoringLodge)
  }

  await test.step("Bethéis: cadastro obrigatório e número único", async () => {
    await openList()
    await page.getByRole("link", { name: "Criar Bethel", exact: true }).click()
    await page
      .getByRole("button", { name: "Cadastrar bethel", exact: true })
      .click()
    await expect(
      page.getByText("Informe o nome do Bethel.", { exact: true }),
    ).toBeVisible()
    await fillForm()
    const created = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/bethels" &&
        response.request().method() === "POST",
    )
    await page
      .getByRole("button", { name: "Cadastrar bethel", exact: true })
      .click()
    const response = await created
    bethel = await response.json()
    registerBethel(bethel.id)
    expect(response.status()).toBe(201)
    await expect(
      page.getByRole("heading", { name: input.name, exact: true }),
    ).toBeVisible()
    await openList()
    await page.getByRole("link", { name: "Criar Bethel", exact: true }).click()
    await fillForm()
    const duplicate = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/bethels" &&
        response.request().method() === "POST",
    )
    await page
      .getByRole("button", { name: "Cadastrar bethel", exact: true })
      .click()
    expect((await duplicate).status()).toBe(409)
    await expect(
      page.getByText("Este número já está cadastrado.", { exact: true }),
    ).toBeVisible()
    await page.getByRole("link", { name: "Cancelar", exact: true }).click()
  })

  await test.step("Bethéis: edição persistida e mudança de situação", async () => {
    await openDetails()
    await page.getByRole("link", { name: "Editar bethel", exact: true }).click()
    await page
      .getByRole("textbox", { name: "Cidade", exact: true })
      .fill("Natal")
    const updated = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === `/api/bethels/${bethel.id}` &&
        response.request().method() === "PUT",
    )
    await page
      .getByRole("button", { name: "Salvar alterações", exact: true })
      .click()
    expect((await updated).status()).toBe(200)
    await expect(
      page.getByRole("heading", { name: input.name, exact: true }),
    ).toBeVisible()
    await page.reload()
    await expect(
      page.getByRole("heading", { name: "Visão geral", exact: true }),
    ).toBeVisible()
    await openDetails()
    const details = page.getByRole("region", { name: input.name, exact: true })
    await expect(details).toContainText("Natal")
    await page
      .getByRole("button", { name: "Desativar bethel", exact: true })
      .click()
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Cancelar", exact: true })
      .click()
    await expect(details).toContainText("Ativo")
    await page
      .getByRole("button", { name: "Desativar bethel", exact: true })
      .click()
    const deactivated = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname ===
          `/api/bethels/${bethel.id}/deactivate` &&
        response.request().method() === "PATCH",
    )
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Desativar", exact: true })
      .click()
    expect((await deactivated).status()).toBe(200)
    await expect(details).toContainText("Inativo")
    await openList()
    await page
      .getByRole("textbox", { name: "Buscar bethéis por nome" })
      .fill(input.name)
    await page
      .getByRole("combobox", { name: "Filtrar bethéis por situação" })
      .click()
    await page.getByRole("option", { name: "Ativo", exact: true }).click()
    await expect(
      page.getByRole("heading", {
        name: "Nenhum Bethel encontrado.",
        exact: true,
      }),
    ).toBeVisible()
    await page
      .getByRole("combobox", { name: "Filtrar bethéis por situação" })
      .click()
    await page.getByRole("option", { name: "Inativo", exact: true }).click()
    await page
      .getByRole("link", { name: `Ver detalhes de ${input.name}`, exact: true })
      .click()
    await page
      .getByRole("button", { name: "Reativar bethel", exact: true })
      .click()
    const activated = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname ===
          `/api/bethels/${bethel.id}/activate` &&
        response.request().method() === "PATCH",
    )
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Reativar", exact: true })
      .click()
    expect((await activated).status()).toBe(200)
    await expect(details).toContainText("Ativo")
  })

  await test.step("Bethéis: membro acessa somente seu Bethel", async () => {
    const ownLink = memberPage
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Meu Bethel", exact: true })
    const ownPath = await ownLink.getAttribute("href")
    expect(ownPath).toMatch(/^\/betheis\/\d+$/)
    const ownId = Number(ownPath?.split("/").pop())
    expect(ownId).not.toBe(bethel.id)
    const allowed = memberPage.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === `/api/bethels/${ownId}` &&
        response.request().method() === "GET",
    )
    await ownLink.click()
    const response = await allowed
    expect(response.status()).toBe(200)
    const ownBethel = await response.json()
    await expect(
      memberPage.getByRole("heading", { name: ownBethel.name, exact: true }),
    ).toBeVisible()
    await expect(
      memberPage.getByRole("link", { name: "Editar bethel", exact: true }),
    ).toHaveCount(0)
    await expect(
      memberPage.getByRole("button", { name: "Desativar bethel", exact: true }),
    ).toHaveCount(0)
    const authorization = await response.request().headerValue("authorization")
    if (!authorization) throw new Error("Token do membro ausente.")
    const denied = await memberPage.evaluate(
      async ({ authorization, bethel }) => {
        const headers = {
          Authorization: authorization,
          "Content-Type": "application/json",
        }
        const read = await fetch(`/api/bethels/${bethel.id}`, { headers })
        const body = await read.json()
        const write = await fetch(`/api/bethels/${bethel.id}`, {
          method: "PUT",
          headers,
          body: JSON.stringify({ ...bethel, city: "Alteração indevida E2E" }),
        })
        const list = await fetch("/api/bethels", { headers })
        return {
          read: read.status,
          write: write.status,
          list: list.status,
          body,
        }
      },
      { authorization, bethel },
    )
    expect(denied.read).toBe(403)
    expect(denied.write).toBe(403)
    expect(denied.list).toBe(403)
    expect(denied.body).not.toHaveProperty("name")
    await page.reload()
    await expect(
      page.getByRole("heading", { name: "Visão geral", exact: true }),
    ).toBeVisible()
    await openDetails()
    await page.getByRole("link", { name: "Editar bethel", exact: true }).click()
    await expect(
      page.getByRole("textbox", { name: "Cidade", exact: true }),
    ).toHaveValue("Natal")
    await page.getByRole("link", { name: "Cancelar", exact: true }).click()
    await memberPage.getByRole("button", { name: "Menu do usuário" }).click()
    await memberPage.getByRole("menuitem", { name: "Meu perfil" }).click()
    await expect(
      memberPage.getByRole("region", { name: "Meu perfil" }),
    ).toContainText(ownBethel.name)
  })
}
