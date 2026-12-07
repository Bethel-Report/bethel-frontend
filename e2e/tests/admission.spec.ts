import { expect } from "@playwright/test"
import { test } from "../helpers/fixtures"
import { selectBethel } from "../helpers/bethel-picker"

test("convite permite definir senha e concluir cadastro", async ({
  admin,
  data,
  cleanup,
  browser,
  request,
}) => {
  test.setTimeout(120_000)
  const page = admin.page
  const bethel = await data.createBethel("Admissão")
  const account = data.trackAccount("admission")
  const { email, password } = account
  const mailpitUrl = process.env.E2E_MAILPIT_URL
  const frontendUrl = process.env.E2E_FRONTEND_BASE_URL
  if (!mailpitUrl || !frontendUrl)
    throw new Error("URLs de Mailpit e front-end E2E ausentes.")

  await page.getByRole("link", { name: "Usuários e membros" }).click()
  await page.getByRole("link", { name: "Convidar membro" }).click()
  await page.getByRole("combobox", { name: "Perfil" }).click()
  await page
    .getByRole("option", { name: "Membro ativo", exact: true })
    .click({ timeout: 10_000 })
  await selectBethel(page, bethel.name)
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
  account.invitationId = (await invitationResponse.json()).id
  const invitationToken =
    (await invitationResponse.request().headerValue("authorization")) ??
    undefined
  expect(invitationToken).toMatch(/^Bearer\s.+$/)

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

  const context = await browser.newContext()
  cleanup.defer(() => context.close())
  const memberPage = await context.newPage()
  memberPage.setDefaultTimeout(15_000)
  await memberPage.goto(encodedActionUrl.replaceAll("&amp;", "&"))
  await memberPage.getByRole("link", { name: "Click here to proceed" }).click()
  await memberPage.locator("#password-new").fill(password)
  await memberPage.locator("#password-confirm").fill(password)
  await memberPage.getByRole("button", { name: "Submit", exact: true }).click()
  await expect(memberPage.locator("#password-new")).not.toBeVisible()
  await memberPage.goto(frontendUrl)
  const enter = memberPage.getByRole("button", { name: "Entrar", exact: true })
  const admission = memberPage.getByRole("heading", {
    name: "Concluir cadastro",
  })
  await expect(
    enter.or(memberPage.locator("#username, #firstName")).or(admission),
  ).toBeVisible({ timeout: 30_000 })
  if (await enter.isVisible()) await enter.click()
  await expect(
    memberPage
      .locator("#username, #firstName")
      .or(memberPage.getByRole("heading", { name: "Concluir cadastro" })),
  ).toBeVisible({ timeout: 30_000 })
  if (await memberPage.locator("#username").isVisible()) {
    await memberPage.locator("#username").fill(email)
    await memberPage.locator("#password").fill(password)
    await memberPage.locator("#kc-login").click()
  }

  await expect(
    memberPage
      .locator("#firstName")
      .or(memberPage.getByRole("heading", { name: "Concluir cadastro" })),
  ).toBeVisible({ timeout: 30_000 })
  if (await memberPage.locator("#firstName").isVisible()) {
    await memberPage.locator("#firstName").fill("Membro E2E")
    await memberPage.locator("#lastName").fill("Convite")
    await memberPage
      .getByRole("button", { name: "Submit", exact: true })
      .click()
  }

  await expect(
    memberPage.getByRole("heading", { name: "Concluir cadastro" }),
  ).toBeVisible({ timeout: 30_000 })

  const admissionResponsePromise = memberPage.waitForResponse(
    (response) =>
      response.url().includes("/api/admission/complete") &&
      response.request().method() === "POST",
  )
  await memberPage.getByLabel("Nome").fill(`Membro E2E ${Date.now()}`)
  await memberPage.getByLabel("Data de nascimento").fill("2000-01-01")
  await memberPage.getByLabel("Cidade").fill("Fortaleza")
  await memberPage.getByLabel("Endereço").fill("Rua E2E, 1")
  await memberPage.getByRole("checkbox", { name: "Membro" }).check()
  await memberPage.getByRole("button", { name: "Concluir cadastro" }).click()

  const admissionResponse = await admissionResponsePromise
  account.admitted = admissionResponse.status() === 201
  const authorization = await admissionResponse
    .request()
    .headerValue("authorization")
  expect(authorization).toMatch(/^Bearer\s.+$/)
  account.token = authorization?.replace(/^Bearer\s+/, "")
  expect(admissionResponse.status()).toBe(201)

  await expect(
    memberPage.getByRole("heading", {
      name: "Postagens",
      exact: true,
    }),
  ).toBeVisible({ timeout: 30_000 })
  await memberPage.getByRole("button", { name: "Menu do usuário" }).click()
  await memberPage.getByRole("menuitem", { name: "Meu perfil" }).click()
  await expect(
    memberPage.getByRole("region", { name: "Meu perfil" }),
  ).toContainText(email)
  await expect(
    memberPage.getByText("Membro ativo", { exact: true }),
  ).toBeVisible()
})
