import { randomUUID } from "node:crypto"
import { expect, type Page } from "@playwright/test"
import { loginAsMember } from "../helpers/auth"
import { selectBethel } from "../helpers/bethel-picker"
import { test } from "../helpers/fixtures"
import {
  checkPagination,
  filterListing,
  recoverListing,
} from "../helpers/listings"
import type { Account, Bethel } from "../helpers/test-data"

test.setTimeout(240_000)

test("listagens: paginação, filtros vazios e recuperação após falhas", async ({
  admin,
  council,
  data,
  browser,
}) => {
  const page = admin.page
  const prefix = `listagem-${randomUUID().slice(0, 12)}`
  const bethels: Bethel[] = []
  const accounts: (Account & { id: number })[] = []
  const forms: Awaited<ReturnType<typeof data.createForm>>[] = []
  const posts: string[] = []
  const transactions: string[] = []

  async function open(target: Page, label: string) {
    await target
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: label, exact: true })
      .click()
  }

  await test.step("Prepara registros próprios além do tamanho de cada página", async () => {
    for (let index = 0; index < 7; index++) {
      const bethel = await data.createBethel(prefix)
      bethels.push(bethel)
      accounts.push(
        await data.createMember(bethel, "CONSELHO_DE_BETHEL", prefix),
      )
    }
    for (let index = 0; index < 6; index++) {
      forms.push(await data.createForm(prefix))
      const description = `${prefix} movimento ${index + 1}`
      const created = await admin.request.post(
        `/api/bethels/${council.bethel.id}/transactions`,
        {
          data: {
            type: "RECEITA",
            amount: 10.25,
            transactionDate: "2025-02-15",
            description,
          },
        },
      )
      expect(created.status()).toBe(201)
      data.trackTransaction(council.bethel.id, (await created.json()).id)
      transactions.push(description)
    }
    for (let index = 0; index < 11; index++) {
      const title = `${prefix} publicação ${index + 1}`
      const created = await admin.request.post("/api/publications", {
        data: {
          title,
          content: "Dados próprios de paginação E2E",
          type: "GUIDANCE",
          activityDate: null,
          bethelId: null,
          audience: "USERS",
          displayFrom: null,
          displayUntil: null,
          targetBethelIds: [],
          targetUserIds: [council.account.id],
        },
      })
      expect(created.status()).toBe(201)
      data.trackPublication((await created.json()).id)
      posts.push(title)
    }
  })

  await test.step("Usuários: erro recuperável, sete registros em duas páginas e busca vazia", async () => {
    const region = page.getByRole("region", {
      name: "Usuários e membros",
      exact: true,
    })
    await recoverListing(
      page,
      "/api/users",
      () => open(page, "Usuários e membros"),
      region,
    )
    const input = page.getByRole("textbox", {
      name: "Buscar usuários por e-mail",
    })
    await filterListing(page, "/api/users", "email", input, `e2e.${prefix}`)
    await checkPagination(
      region,
      "Paginação de usuários",
      region.getByRole("table").getByText(new RegExp(`^e2e[.]${prefix}`)),
      accounts.map((account) => account.email),
      6,
    )
    await filterListing(
      page,
      "/api/users",
      "email",
      input,
      `${prefix}-inexistente`,
    )
    await expect(
      region
        .getByRole("table")
        .getByText("Nenhum usuário encontrado.", { exact: true }),
    ).toBeVisible()
    await input.fill(`e2e.${prefix}`)
    await expect(
      region
        .getByRole("navigation", { name: "Paginação de usuários" })
        .getByRole("button", { name: "Página anterior" }),
    ).toBeDisabled()
  })

  await test.step("Bethéis: erro recuperável, paginação e busca sem resultados", async () => {
    const region = page.getByRole("region", { name: "Bethéis", exact: true })
    await recoverListing(
      page,
      "/api/bethels",
      () => open(page, "Bethéis"),
      region,
    )
    const input = page.getByRole("textbox", { name: "Buscar bethéis por nome" })
    await filterListing(page, "/api/bethels", "name", input, prefix)
    await checkPagination(
      region,
      "Paginação de bethéis",
      region.getByRole("link", {
        name: new RegExp(`^Ver detalhes de Bethel E2E ${prefix}`),
      }),
      bethels.map((bethel) => bethel.name),
      6,
    )
    await filterListing(
      page,
      "/api/bethels",
      "name",
      input,
      `${prefix}-inexistente`,
    )
    await expect(
      region.getByText("Nenhum Bethel encontrado.", { exact: true }),
    ).toBeVisible()
  })

  await test.step("Formulários: erro recuperável, paginação do catálogo filtrado e busca vazia", async () => {
    const region = page.getByRole("region", {
      name: "Formulários",
      exact: true,
    })
    await recoverListing(
      page,
      "/api/forms",
      () => open(page, "Formulários"),
      region,
    )
    const input = page.getByRole("textbox", {
      name: "Buscar formulários por título ou descrição",
    })
    await input.fill(prefix)
    await checkPagination(
      region,
      "Paginação de formulários",
      region
        .getByRole("table")
        .getByText(new RegExp(`^Formulário E2E ${prefix}`)),
      forms.map((form) => form.name),
      5,
    )
    await input.fill(`${prefix}-inexistente`)
    await expect(
      region
        .getByRole("table")
        .getByText("Nenhum formulário encontrado.", { exact: true }),
    ).toBeVisible()
    await input.fill(prefix)
    await expect(
      region
        .getByRole("navigation", {
          name: "Paginação de formulários",
          exact: true,
        })
        .getByRole("button", { name: "Página anterior" }),
    ).toBeDisabled()
  })

  await test.step("Publicações: recuperação, paginação de onze registros e filtro vazio", async () => {
    const region = page.getByRole("region", { name: "Postagens", exact: true })
    await recoverListing(
      page,
      "/api/publications",
      () => open(page, "Postagens"),
      region,
    )
    await page.getByRole("combobox", { name: "Modo de visualização" }).click()
    await page
      .getByRole("option", { name: "Gerenciamento", exact: true })
      .click()
    const input = page.getByRole("textbox", {
      name: "Buscar postagens por título",
    })
    await filterListing(page, "/api/publications", "title", input, prefix)
    await checkPagination(
      region,
      "Paginação de postagens",
      region.getByRole("link", {
        name: new RegExp(`^Ver postagem: ${prefix}`),
      }),
      posts,
      6,
    )
    await filterListing(
      page,
      "/api/publications",
      "title",
      input,
      `${prefix}-inexistente`,
    )
    await expect(
      region.getByText("Nenhuma postagem encontrada.", { exact: true }),
    ).toBeVisible()
  })

  await test.step("Finanças: recuperação, paginação por Bethel e período sem movimentações", async () => {
    const region = page.getByRole("region", { name: "Finanças", exact: true })
    await recoverListing(
      page,
      "/api/transactions/overview",
      () => open(page, "Finanças"),
      region,
    )
    await selectBethel(page, council.bethel.name)
    await checkPagination(
      region,
      "Paginação de movimentações",
      region.getByRole("table").getByRole("cell").filter({ hasText: prefix }),
      transactions,
      5,
    )
    await page.getByLabel("Data inicial", { exact: true }).fill("1900-01-01")
    await page.getByLabel("Data final", { exact: true }).fill("1900-01-02")
    await expect(
      region
        .getByRole("table")
        .getByText("Nenhuma movimentação encontrada.", { exact: true }),
    ).toBeVisible()
  })

  await test.step("Notificações: recuperação e paginação de eventos reais do destinatário", async () => {
    const target = council.page
    const region = target.getByRole("region", {
      name: "Notificações",
      exact: true,
    })
    await recoverListing(
      target,
      "/api/notifications",
      () => open(target, "Notificações"),
      region,
    )
    await checkPagination(
      region,
      "Paginação de notificações",
      region.getByRole("heading", {
        name: new RegExp(`^Nova publicação: ${prefix}`),
      }),
      posts.map((title) => `Nova publicação: ${title}`),
    )
  })

  await test.step("Respostas: erro recuperável, formulário sem envios e seis Bethéis em duas páginas", async () => {
    const region = page.getByRole("region", {
      name: "Respostas dos bethéis",
      exact: true,
    })
    await recoverListing(
      page,
      "/api/reports",
      async () => {
        await open(page, "Formulários")
        await page
          .getByRole("textbox", {
            name: "Buscar formulários por título ou descrição",
          })
          .fill(forms[0].name)
        await page
          .getByRole("table")
          .getByRole("link", {
            name: `Visualizar ${forms[0].name}`,
            exact: true,
          })
          .click()
      },
      region,
    )
    await expect(
      region
        .getByRole("table")
        .getByText("Nenhum Bethel enviou respostas para este formulário.", {
          exact: true,
        }),
    ).toBeVisible()
    expect(
      (await admin.request.patch(`/api/forms/${forms[0].id}/publish`)).status(),
    ).toBe(200)
    for (let index = 0; index < 6; index++) {
      const context = await browser.newContext()
      try {
        const actorPage = await context.newPage()
        actorPage.setDefaultTimeout(15_000)
        accounts[index].token = await loginAsMember(
          actorPage,
          accounts[index].email,
          accounts[index].password,
        )
        const headers = { Authorization: `Bearer ${accounts[index].token}` }
        const created = await admin.request.post("/api/reports", {
          headers,
          data: { formId: forms[0].id },
        })
        expect(created.status()).toBe(201)
        const id = (await created.json()).id
        expect(
          (
            await admin.request.put(`/api/reports/${id}/answers`, {
              headers,
              data: {
                answers: [
                  {
                    fieldId: forms[0].fields[0].id,
                    value: `${prefix} resposta ${index}`,
                  },
                ],
              },
            })
          ).status(),
        ).toBe(200)
        expect(
          (
            await admin.request.patch(`/api/reports/${id}/submit`, { headers })
          ).status(),
        ).toBe(200)
      } finally {
        await context.close()
      }
    }
    await page.reload()
    await expect(
      page.getByRole("heading", { name: "Visão geral", exact: true }),
    ).toBeVisible({ timeout: 30_000 })
    await open(page, "Formulários")
    await page
      .getByRole("textbox", {
        name: "Buscar formulários por título ou descrição",
      })
      .fill(forms[0].name)
    await page
      .getByRole("table")
      .getByRole("link", { name: `Visualizar ${forms[0].name}`, exact: true })
      .click()
    await checkPagination(
      region,
      "Paginação de respostas",
      region
        .getByRole("table")
        .getByRole("cell")
        .filter({ hasText: `Bethel E2E ${prefix}` }),
      bethels.slice(0, 6).map((bethel) => bethel.name),
      5,
    )
  })

  await test.step("Histórico de gerações: vazio, paginação e recuperação após parâmetros inválidos pela API", async () => {
    const path = `/api/bethels/${council.bethel.id}/report-generations`
    const headers = { Authorization: `Bearer ${council.account.token}` }
    const empty = await admin.request.get(path, { headers })
    expect(empty.status()).toBe(200)
    expect(await empty.json()).toMatchObject({ content: [], totalElements: 0 })
    const ids: number[] = []
    for (let index = 0; index < 3; index++) {
      const created = await admin.request.post(path, {
        headers,
        data: {
          type: "FINANCEIRO",
          format: "PDF",
          periodStart: "2025-02-01",
          periodEnd: "2025-02-28",
        },
      })
      expect(created.status()).toBe(201)
      ids.push((await created.json()).id)
    }
    const observed: number[] = []
    for (const page of [0, 1]) {
      const response = await admin.request.get(path, {
        headers,
        params: { page, size: 2 },
      })
      expect(response.status()).toBe(200)
      const result = await response.json()
      expect(result).toMatchObject({
        number: page,
        size: 2,
        totalElements: 3,
        totalPages: 2,
      })
      expect(result.content).toHaveLength(page === 0 ? 2 : 1)
      observed.push(...result.content.map((item: { id: number }) => item.id))
    }
    expect(observed.sort()).toEqual(ids.sort())
    expect(new Set(observed).size).toBe(3)
    expect(
      (
        await admin.request.get(path, { headers, params: { page: -1 } })
      ).status(),
    ).toBe(400)
    expect((await admin.request.get(path, { headers })).status()).toBe(200)
    await expect
      .poll(
        async () => {
          const response = await admin.request.get(path, { headers })
          expect(response.status()).toBe(200)
          const result = await response.json()
          return result.content.map(
            (item: { status: string; failureReason: string | null }) => ({
              status: item.status,
              failureReason: item.failureReason,
            }),
          )
        },
        { timeout: 60_000, intervals: [500, 1_000, 2_000] },
      )
      .toEqual(
        Array.from({ length: 3 }, () => ({
          status: "COMPLETED",
          failureReason: null,
        })),
      )
  })
})
