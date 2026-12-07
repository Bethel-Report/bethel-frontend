import { randomUUID } from "node:crypto"
import { expect, type Page } from "@playwright/test"
import { selectBethel } from "../helpers/bethel-picker"
import { test } from "../helpers/fixtures"

test.setTimeout(150_000)

test("transações: receitas, despesas, saldo, filtros e isolamento", async ({
  admin,
  council,
  member,
  data,
}) => {
  const page = council.page
  const path = `/api/bethels/${council.bethel.id}/transactions`
  const revenue = `Receita E2E ${randomUUID()}`
  const expense = `Despesa E2E ${randomUUID()}`
  const date = "2025-02-15"
  const revenueInput = {
    type: "RECEITA",
    amount: 150.75,
    transactionDate: date,
    description: revenue,
  }
  const ids: number[] = []
  const table = page.getByRole("table")
  const row = (description: string) =>
    table.getByRole("row").filter({ hasText: description })

  async function openFinances(target: Page) {
    await target
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Finanças", exact: true })
      .click()
    await expect(
      target.getByRole("heading", { name: "Finanças", exact: true }),
    ).toBeVisible()
  }

  async function expectSummary(
    target: Page,
    income: string,
    expenses: string,
    balance: string,
  ) {
    for (const [label, amount] of [
      ["Total de receitas", income],
      ["Total de despesas", expenses],
      ["Saldo", balance],
    ]) {
      await expect(
        target.getByText(label, { exact: true }).locator("../.."),
      ).toContainText(amount)
    }
  }

  await test.step("Conselho cadastra receita e despesa com validação de valor", async () => {
    await openFinances(page)
    for (const [description, type, amount] of [
      [revenue, "Receita", "150,75"],
      [expense, "Despesa", "40,25"],
    ]) {
      await page
        .getByRole("button", { name: "Criar movimentação", exact: true })
        .click()
      const dialog = page.getByRole("dialog", {
        name: "Criar movimentação",
        exact: true,
      })
      if (description === revenue) {
        await dialog
          .getByRole("button", { name: "Cadastrar movimentação", exact: true })
          .click()
        await expect(
          dialog.getByText("Informe a descrição.", { exact: true }),
        ).toBeVisible()
      }
      await dialog
        .getByRole("textbox", { name: /^Descrição/ })
        .fill(description)
      await dialog
        .getByLabel("Data da movimentação", { exact: false })
        .fill(date)
      await dialog.getByRole("combobox", { name: /^Tipo/ }).click()
      await page.getByRole("option", { name: type, exact: true }).click()
      if (description === revenue) {
        await dialog.getByRole("textbox", { name: /^Valor/ }).fill("0")
        await dialog
          .getByRole("button", { name: "Cadastrar movimentação", exact: true })
          .click()
        await expect(
          dialog.getByText("O valor mínimo é R$ 0,01.", { exact: true }),
        ).toBeVisible()
      }
      await dialog.getByRole("textbox", { name: /^Valor/ }).fill(amount)
      const created = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === path &&
          response.request().method() === "POST",
      )
      await dialog
        .getByRole("button", { name: "Cadastrar movimentação", exact: true })
        .click()
      const response = await created
      expect(response.status()).toBe(201)
      const transaction = await response.json()
      ids.push(transaction.id)
      data.trackTransaction(council.bethel.id, transaction.id)
      expect(transaction.bethelId).toBe(council.bethel.id)
      expect(transaction.userId).toBe(council.account.id)
      expect(transaction.amount).toBe(Number(amount.replace(",", ".")))
      await expect(dialog).toHaveCount(0)
      await expect(row(description)).toContainText(amount)
    }
    await expectSummary(page, "150,75", "40,25", "110,50")
  })

  await test.step("Edição persiste e recalcula os totais", async () => {
    await row(expense)
      .getByRole("button", { name: `Editar ${expense}`, exact: true })
      .click()
    const dialog = page.getByRole("dialog", {
      name: "Editar movimentação",
      exact: true,
    })
    await expect(dialog.getByRole("textbox", { name: /^Valor/ })).toHaveValue(
      "40,25",
    )
    await dialog.getByRole("textbox", { name: /^Valor/ }).fill("50,25")
    const updated = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === `${path}/${ids[1]}` &&
        response.request().method() === "PUT",
    )
    await dialog
      .getByRole("button", { name: "Salvar alterações", exact: true })
      .click()
    expect((await updated).status()).toBe(200)
    await expect(dialog).toHaveCount(0)
    await expectSummary(page, "150,75", "50,25", "100,50")
    await page.reload()
    await expect(
      page.getByRole("heading", { name: "Postagens", exact: true }),
    ).toBeVisible()
    await openFinances(page)
    await expect(row(expense)).toContainText("50,25")
    await expectSummary(page, "150,75", "50,25", "100,50")
  })

  await test.step("Filtros por tipo e período apresentam apenas as movimentações correspondentes", async () => {
    await page
      .getByRole("combobox", { name: "Filtrar por tipo", exact: true })
      .click()
    await page.getByRole("option", { name: "Despesa", exact: true }).click()
    await expect(row(revenue)).toHaveCount(0)
    await expect(row(expense)).toBeVisible()
    await expectSummary(page, "0,00", "50,25", "-R$ 50,25")
    await page
      .getByRole("combobox", { name: "Filtrar por tipo", exact: true })
      .click()
    await page.getByRole("option", { name: "Todos", exact: true }).click()
    await page.getByLabel("Data inicial", { exact: true }).fill("2025-02-16")
    await page.getByLabel("Data final", { exact: true }).fill("2025-02-14")
    await expect(page.getByRole("alert")).toHaveText(
      "A data inicial deve ser anterior ou igual à data final.",
    )
    await page.getByLabel("Data final", { exact: true }).fill("2025-02-17")
    await expect(
      table.getByText("Nenhuma movimentação encontrada.", { exact: true }),
    ).toBeVisible()
    await expectSummary(page, "0,00", "0,00", "0,00")
    await page.getByLabel("Data inicial", { exact: true }).fill(date)
    await page.getByLabel("Data final", { exact: true }).fill(date)
    await expect(row(revenue)).toBeVisible()
    await expect(row(expense)).toBeVisible()
    await expectSummary(page, "150,75", "50,25", "100,50")
  })

  await test.step("Grande Conselho consulta e outro Bethel não consegue ler ou alterar os dados", async () => {
    await openFinances(admin.page)
    await selectBethel(admin.page, council.bethel.name)
    await expect(
      admin.page
        .getByRole("table")
        .getByRole("row")
        .filter({ hasText: revenue }),
    ).toBeVisible()
    await expectSummary(admin.page, "150,75", "50,25", "100,50")
    const councilHeaders = { Authorization: `Bearer ${council.account.token}` }
    const otherPath = `/api/bethels/${member.bethel.id}/transactions`
    expect(
      (
        await admin.request.get(otherPath, { headers: councilHeaders })
      ).status(),
    ).toBe(403)
    expect(
      (
        await admin.request.post(otherPath, {
          headers: councilHeaders,
          data: revenueInput,
        })
      ).status(),
    ).toBe(403)
    const headers = { Authorization: `Bearer ${member.account.token}` }
    expect((await admin.request.get(otherPath, { headers })).status()).toBe(403)
    for (const suffix of ["", `/${ids[0]}`]) {
      expect(
        (await admin.request.get(`${path}${suffix}`, { headers })).status(),
      ).toBe(403)
    }
    expect(
      (
        await admin.request.get("/api/transactions/overview", { headers })
      ).status(),
    ).toBe(403)
    expect(
      (
        await admin.request.post(path, { headers, data: revenueInput })
      ).status(),
    ).toBe(403)
    expect(
      (
        await admin.request.put(`${path}/${ids[0]}`, {
          headers,
          data: { ...revenueInput, amount: 1 },
        })
      ).status(),
    ).toBe(403)
    expect(
      (await admin.request.delete(`${path}/${ids[0]}`, { headers })).status(),
    ).toBe(403)
    const preserved = await admin.request.get(`${path}/${ids[0]}`)
    expect(preserved.status()).toBe(200)
    expect((await preserved.json()).amount).toBe(150.75)
    const own = await admin.request.get(
      `/api/bethels/${member.bethel.id}/transactions/${ids[0]}`,
    )
    expect(own.status()).toBe(404)
  })

  await test.step("Exclusão pela interface remove os registros e zera o saldo", async () => {
    for (const [index, description] of [revenue, expense].entries()) {
      await row(description)
        .getByRole("button", { name: `Remover ${description}`, exact: true })
        .click()
      const deleted = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === `${path}/${ids[index]}` &&
          response.request().method() === "DELETE",
      )
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Remover movimentação", exact: true })
        .click()
      expect((await deleted).status()).toBe(204)
      await expect(row(description)).toHaveCount(0)
      expect((await admin.request.get(`${path}/${ids[index]}`)).status()).toBe(
        404,
      )
    }
    await expectSummary(page, "0,00", "0,00", "0,00")
    await expect(
      table.getByText("Nenhuma movimentação encontrada.", { exact: true }),
    ).toBeVisible()
  })
})
