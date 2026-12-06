import {
  expect,
  test as base,
  type APIRequestContext,
  type Page,
} from "@playwright/test"
import { loginAsBootstrapAdmin } from "../helpers/auth"

type Cleanup = { run?: (request: APIRequestContext) => Promise<void> }

const test = base.extend<{ cleanup: Cleanup }>({
  cleanup: [
    async ({ playwright }, use) => {
      const cleanup: Cleanup = {}
      await use(cleanup)
      const request = await playwright.request.newContext({ timeout: 15_000 })
      try {
        await cleanup.run?.(request)
      } finally {
        await request.dispose()
      }
    },
    { timeout: 30_000 },
  ],
})

async function deleteTemporaryIdentity(
  request: APIRequestContext,
  keycloakUrl: string,
  clientSecret: string,
  email: string,
) {
  const tokenResponse = await request.post(
    `${keycloakUrl}/realms/bethel-report/protocol/openid-connect/token`,
    {
      form: {
        grant_type: "client_credentials",
        client_id: "bethel-backend-admin",
        client_secret: clientSecret,
      },
    },
  )

  expect(tokenResponse.ok()).toBeTruthy()
  const { access_token: accessToken } = await tokenResponse.json()
  const usersResponse = await request.get(
    `${keycloakUrl}/admin/realms/bethel-report/users`,
    {
      params: { email, exact: "true" },
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  )

  expect(usersResponse.ok()).toBeTruthy()
  const users: { id: string; email: string }[] = await usersResponse.json()

  for (const user of users.filter((candidate) => candidate.email === email)) {
    const deleteResponse = await request.delete(
      `${keycloakUrl}/admin/realms/bethel-report/users/${user.id}`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    )
    expect(deleteResponse.status()).toBe(204)
  }
}

async function ensureInvitationBethel(page: Page) {
  const name = "Bethel E2E Convites"
  const listResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/bethels?") &&
      response.request().method() === "GET",
  )
  await page.getByRole("link", { name: "Bethéis" }).click()
  const listResponse = await listResponsePromise
  const bethels = await listResponse.json()
  const existing = bethels.content.find(
    (bethel: { name: string; id: number }) => bethel.name === name,
  )

  if (existing) return name

  await page.getByRole("link", { name: "Criar Bethel" }).click()
  await page
    .getByLabel("Número cadastral")
    .fill(String(1_000_000_000 + (Date.now() % 1_000_000_000)))
  await page.getByLabel("Nome do Bethel").fill(name)
  await page.getByLabel("Data de fundação").fill("2020-01-01")
  await page.getByLabel("Cidade").fill("Fortaleza")
  await page.getByLabel("Endereço").fill("Endereço reservado para E2E")
  await page.getByLabel("E-mail").fill("bethel-e2e@bethelreport.local")
  await page.getByLabel("Loja patrocinadora").fill("Loja E2E")

  const createResponsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/bethels") &&
      response.request().method() === "POST",
  )
  await page.getByRole("button", { name: "Cadastrar bethel" }).click()
  const createResponse = await createResponsePromise
  expect(createResponse.status()).toBe(201)
  await expect(page).toHaveURL(/\/betheis\/\d+$/)

  return name
}

test("convite permite definir senha, concluir cadastro e autenticar o membro", async ({
  page,
  request,
  cleanup,
}) => {
  test.setTimeout(120_000)
  page.setDefaultTimeout(15_000)

  const email = `e2e.admission.${Date.now()}@example.com`
  const password = `E2e-${Date.now()}-Aa1!`
  const clientSecret = process.env.E2E_KEYCLOAK_ADMIN_CLIENT_SECRET
  const mailpitUrl = process.env.E2E_MAILPIT_URL
  const keycloakUrl = process.env.E2E_KEYCLOAK_URL
  const frontendUrl = process.env.E2E_FRONTEND_BASE_URL

  if (!clientSecret || !mailpitUrl || !keycloakUrl || !frontendUrl) {
    throw new Error(
      "Configuração E2E incompleta. Confira as variáveis locais de Keycloak, Mailpit e front-end.",
    )
  }

  const state: {
    invitationId?: number
    adminToken?: string
    admissionToken?: string
    admissionPage?: Page
    admissionCompleted: boolean
    accountDeleted: boolean
  } = { admissionCompleted: false, accountDeleted: false }

  cleanup.run = async (request) => {
    if (
      state.admissionCompleted &&
      state.admissionToken &&
      !state.accountDeleted
    ) {
      const response = await request.delete(
        new URL("/api/users/me/delete", frontendUrl).toString(),
        { headers: { Authorization: state.admissionToken } },
      )
      expect([204, 404]).toContain(response.status())
    } else if (!state.admissionCompleted && state.adminToken) {
      if (state.invitationId) {
        const revokeResponse = await request.delete(
          new URL(
            `/api/invitations/${state.invitationId}`,
            frontendUrl,
          ).toString(),
          { headers: { Authorization: state.adminToken } },
        )
        expect([204, 404]).toContain(revokeResponse.status())
      }

      await deleteTemporaryIdentity(request, keycloakUrl, clientSecret, email)
    }
    await state.admissionPage?.close()
  }

  await loginAsBootstrapAdmin(page)
  const bethelName = await ensureInvitationBethel(page)
  await page.getByRole("link", { name: "Usuários e membros" }).click()
  await page.getByRole("link", { name: "Convidar membro" }).click()
  await page.getByRole("combobox", { name: "Perfil" }).click()
  await page
    .getByRole("option", { name: "Membro ativo", exact: true })
    .click({ timeout: 10_000 })
  await page.getByRole("button", { name: "Bethel" }).click()
  await page
    .getByRole("option", { name: bethelName, exact: true })
    .click({ timeout: 10_000 })
  await page.getByLabel("E-mail").fill(email)
  await expect(page.getByLabel("E-mail")).toHaveValue(email)

  const invitationResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/invitations") &&
      response.request().method() === "POST",
  )
  await page.getByRole("button", { name: "Enviar convite" }).click()
  const invitationResponse = await invitationResponsePromise
  expect(invitationResponse.status()).toBe(201)
  state.invitationId = (await invitationResponse.json()).id
  state.adminToken =
    (await invitationResponse.request().headerValue("authorization")) ??
    undefined
  expect(state.adminToken).toMatch(/^Bearer\s.+$/)

  await expect(page).toHaveURL(/\/membros$/)

  let invitationMessageId: string | undefined
  await expect
    .poll(
      async () => {
        const response = await request.get(`${mailpitUrl}/api/v1/messages`)
        const result = await response.json()
        const message = result.messages.find(
          (candidate: { ID: string; To: { Address: string }[] }) =>
            candidate.To.some((recipient) => recipient.Address === email),
        )
        invitationMessageId = message?.ID
        return invitationMessageId
      },
      { timeout: 60_000, intervals: [500, 1_000, 2_000] },
    )
    .toBeTruthy()

  const emailResponse = await request.get(
    `${mailpitUrl}/api/v1/message/${invitationMessageId}`,
  )
  const emailMessage = await emailResponse.json()
  const encodedActionUrl = emailMessage.Text.match(
    /(https?:\/\/[^\s]+\/login-actions\/action-token\?[^\s]+)/i,
  )?.[1]

  if (!encodedActionUrl) {
    throw new Error(
      "O e-mail de convite não contém o link de ação do Keycloak.",
    )
  }

  const browser = page.context().browser()
  if (!browser)
    throw new Error("Não foi possível abrir sessão isolada do navegador.")
  state.admissionPage = await browser.newPage()
  state.admissionPage.setDefaultTimeout(15_000)
  await state.admissionPage.goto(encodedActionUrl.replaceAll("&amp;", "&"))
  await state.admissionPage
    .getByRole("link", { name: "Click here to proceed" })
    .click()
  await state.admissionPage.locator("#password-new").fill(password)
  await state.admissionPage.locator("#password-confirm").fill(password)
  await state.admissionPage
    .getByRole("button", { name: "Submit", exact: true })
    .click()
  await expect(state.admissionPage.locator("#password-new")).not.toBeVisible()
  await state.admissionPage.goto(frontendUrl)
  await state.admissionPage
    .getByRole("button", { name: "Entrar", exact: true })
    .click()
  await expect(
    state.admissionPage
      .locator("#username, #firstName")
      .or(
        state.admissionPage.getByRole("heading", { name: "Concluir cadastro" }),
      ),
  ).toBeVisible()
  if (await state.admissionPage.locator("#username").isVisible()) {
    await state.admissionPage.locator("#username").fill(email)
    await state.admissionPage.locator("#password").fill(password)
    await state.admissionPage.locator("#kc-login").click()
  }

  await expect(
    state.admissionPage
      .locator("#firstName")
      .or(
        state.admissionPage.getByRole("heading", { name: "Concluir cadastro" }),
      ),
  ).toBeVisible()
  if (await state.admissionPage.locator("#firstName").isVisible()) {
    await state.admissionPage.locator("#firstName").fill("Membro E2E")
    await state.admissionPage.locator("#lastName").fill("Convite")
    await state.admissionPage
      .getByRole("button", { name: "Submit", exact: true })
      .click()
  }

  await expect(
    state.admissionPage.getByRole("heading", { name: "Concluir cadastro" }),
  ).toBeVisible({ timeout: 30_000 })

  const admissionResponsePromise = state.admissionPage.waitForResponse(
    (response) =>
      response.url().includes("/api/admission/complete") &&
      response.request().method() === "POST",
  )
  await state.admissionPage.getByLabel("Nome").fill(`Membro E2E ${Date.now()}`)
  await state.admissionPage.getByLabel("Data de nascimento").fill("2000-01-01")
  await state.admissionPage.getByLabel("Cidade").fill("Fortaleza")
  await state.admissionPage.getByLabel("Endereço").fill("Rua E2E, 1")
  await state.admissionPage.getByRole("checkbox", { name: "Membro" }).check()
  await state.admissionPage
    .getByRole("button", { name: "Concluir cadastro" })
    .click()

  const admissionResponse = await admissionResponsePromise
  state.admissionToken =
    (await admissionResponse.request().headerValue("authorization")) ??
    undefined
  expect(state.admissionToken).toMatch(/^Bearer\s.+$/)
  state.admissionCompleted = admissionResponse.status() === 201
  expect(admissionResponse.status()).toBe(201)

  await expect(
    state.admissionPage.getByRole("heading", {
      name: "Postagens",
      exact: true,
    }),
  ).toBeVisible({ timeout: 30_000 })
  await state.admissionPage
    .getByRole("button", { name: "Menu do usuário" })
    .click()
  await state.admissionPage
    .getByRole("menuitem", { name: "Meu perfil" })
    .click()
  await expect(
    state.admissionPage.getByRole("region", { name: "Meu perfil" }),
  ).toContainText(email)
  await expect(
    state.admissionPage.getByText("Membro ativo", { exact: true }),
  ).toBeVisible()

  await state.admissionPage
    .getByRole("button", { name: "Excluir conta" })
    .click()
  await expect(
    state.admissionPage.getByRole("heading", { name: "Excluir sua conta?" }),
  ).toBeVisible()
  await state.admissionPage
    .getByRole("dialog")
    .getByRole("button", { name: "Excluir conta" })
    .click()
  await expect(state.admissionPage).toHaveURL(/\/login$/, { timeout: 30_000 })
  state.accountDeleted = true
})
