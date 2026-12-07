import { expect, test, type Page } from "@playwright/test"

export async function manageUser(
  page: Page,
  memberPage: Page,
  user: { id: number; email: string; bethelName: string },
) {
  const name = `Membro atualizado E2E ${user.id}`
  const detailsPath = `/membros/${user.id}`

  async function reloadDetails() {
    await page.reload()
    await expect(
      page.getByRole("heading", { name: "Visão geral", exact: true }),
    ).toBeVisible()
    await page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Usuários e membros" })
      .click()
    await page
      .getByRole("textbox", { name: "Buscar usuários por e-mail" })
      .fill(user.email)
    await page
      .getByRole("table")
      .getByRole("row")
      .filter({ hasText: user.email })
      .getByRole("link", { name: /^Visualizar / })
      .click()
    await expect(page).toHaveURL(new RegExp(`${detailsPath}$`))
  }

  await test.step("Usuários: busca, filtros e detalhes", async () => {
    await page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Usuários e membros" })
      .click()
    const search = page.getByRole("textbox", {
      name: "Buscar usuários por e-mail",
    })
    const table = page.getByRole("table")
    await search.fill(`ausente.${user.email}`)
    await expect(
      table.getByRole("heading", { name: "Nenhum usuário encontrado." }),
    ).toBeVisible()
    await search.fill(user.email)
    await expect(
      table.getByRole("row").filter({ hasText: user.email }),
    ).toHaveCount(1)
    await page.getByRole("combobox", { name: "Filtrar por situação" }).click()
    await page.getByRole("option", { name: "Inativo", exact: true }).click()
    await expect(
      table.getByRole("heading", { name: "Nenhum usuário encontrado." }),
    ).toBeVisible()
    await page.getByRole("combobox", { name: "Filtrar por situação" }).click()
    await page.getByRole("option", { name: "Ativo", exact: true }).click()
    const row = table.getByRole("row").filter({ hasText: user.email })
    await expect(row).toContainText("Ativo")
    await page.getByRole("button", { name: "Bethel" }).click()
    await page
      .getByRole("option", { name: user.bethelName, exact: true })
      .click()
    await expect(table).toHaveAttribute("aria-busy", "false")
    await row.getByRole("link", { name: /^Visualizar / }).click()
    await expect(page).toHaveURL(new RegExp(`${detailsPath}$`))
    await expect(
      page.getByRole("region", { name: "Dados pessoais" }),
    ).toContainText(user.email)
    await expect(
      page.getByRole("region", { name: "Vínculo no sistema" }),
    ).toContainText(user.bethelName)
  })

  await test.step("Usuários: validação e persistência da edição", async () => {
    await page.getByRole("link", { name: "Editar membro", exact: true }).click()
    await expect(
      page.getByRole("heading", { name: "Editar membro" }),
    ).toBeVisible()
    await expect(
      page.getByRole("textbox", { name: "E-mail", exact: true }),
    ).toHaveAttribute("readonly", "")
    await expect(
      page.getByRole("textbox", { name: "E-mail", exact: true }),
    ).toHaveValue(user.email)
    await page.getByLabel("Nome completo").fill("")
    await page.getByRole("button", { name: "Salvar cadastro" }).click()
    await expect(
      page.getByText("Informe seu nome.", { exact: true }),
    ).toBeVisible()
    await page.getByLabel("Nome completo").fill(name)
    await page
      .getByRole("textbox", { name: "Cidade", exact: true })
      .fill("Natal")
    await page
      .getByRole("textbox", { name: "Endereço", exact: true })
      .fill("Rua Usuários E2E, 2")
    await page
      .getByRole("checkbox", { name: "Voluntariado", exact: true })
      .check()
    const saved = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === `/api/users/${user.id}` &&
        response.request().method() === "PUT",
    )
    await page.getByRole("button", { name: "Salvar cadastro" }).click()
    expect((await saved).status()).toBe(200)
    await expect(page).toHaveURL(new RegExp(`${detailsPath}$`))
    await reloadDetails()
    await expect(
      page.getByRole("region", { name: "Dados pessoais" }),
    ).toContainText(name)
    await page.getByRole("link", { name: "Editar membro", exact: true }).click()
    await expect(
      page.getByRole("textbox", { name: "Cidade", exact: true }),
    ).toHaveValue("Natal")
    await expect(
      page.getByRole("textbox", { name: "Endereço", exact: true }),
    ).toHaveValue("Rua Usuários E2E, 2")
    await expect(
      page.getByRole("checkbox", { name: "Voluntariado", exact: true }),
    ).toBeChecked()
    await page.getByRole("button", { name: "Cancelar", exact: true }).click()
  })

  await test.step("Usuários: alteração, remoção e recriação de permissão", async () => {
    await page
      .getByRole("button", { name: "Editar permissão", exact: true })
      .click()
    let dialog = page.getByRole("dialog")
    await dialog.getByRole("combobox", { name: "Perfil" }).click()
    await page
      .getByRole("option", { name: "Membro de maioridade", exact: true })
      .click()
    const updated = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname.startsWith("/api/permissions/") &&
        response.request().method() === "PUT",
    )
    await dialog.getByRole("button", { name: "Salvar permissão" }).click()
    expect((await updated).status()).toBe(200)
    await expect(dialog).not.toBeVisible()
    await reloadDetails()
    await expect(
      page.getByRole("region", { name: "Vínculo no sistema" }),
    ).toContainText("Membro de maioridade")
    await page
      .getByRole("button", { name: "Remover permissão", exact: true })
      .click()
    dialog = page.getByRole("dialog")
    await dialog.getByRole("button", { name: "Cancelar", exact: true }).click()
    await expect(
      page.getByRole("region", { name: "Vínculo no sistema" }),
    ).toContainText("Membro de maioridade")
    await page
      .getByRole("button", { name: "Remover permissão", exact: true })
      .click()
    const removed = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname.startsWith("/api/permissions/") &&
        response.request().method() === "DELETE",
    )
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Remover permissão", exact: true })
      .click()
    expect((await removed).status()).toBe(204)
    await expect(
      page.getByText("Usuário sem permissão vinculada.", { exact: true }),
    ).toBeVisible()
    await reloadDetails()
    await page
      .getByRole("button", { name: "Criar permissão", exact: true })
      .click()
    dialog = page.getByRole("dialog")
    await expect(
      dialog.getByRole("combobox", { name: "Perfil" }),
    ).toContainText("Membro ativo")
    await dialog.getByRole("button", { name: "Bethel" }).click()
    await page
      .getByRole("option", { name: user.bethelName, exact: true })
      .click()
    const created = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/permissions" &&
        response.request().method() === "POST",
    )
    await dialog.getByRole("button", { name: "Salvar permissão" }).click()
    expect((await created).status()).toBe(201)
    await expect(dialog).not.toBeVisible()
    await memberPage.reload()
    await expect(
      memberPage.getByRole("heading", { name: "Postagens", exact: true }),
    ).toBeVisible()
    await memberPage.getByRole("button", { name: "Menu do usuário" }).click()
    await memberPage.getByRole("menuitem", { name: "Meu perfil" }).click()
    const profile = memberPage.getByRole("region", { name: "Meu perfil" })
    await expect(profile).toContainText(name)
    await expect(profile).toContainText(user.email)
    await expect(profile).toContainText("Membro ativo")
    await expect(profile).toContainText(user.bethelName)
  })
}
