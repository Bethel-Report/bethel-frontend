import { expect, type Page } from "@playwright/test"

export async function loginAsBootstrapAdmin(page: Page) {
  const email = process.env.E2E_LOGIN_EMAIL
  const password = process.env.E2E_LOGIN_PASSWORD

  if (!email || !password) {
    throw new Error(
      "Credenciais ausentes. Configure E2E_BOOTSTRAP_ADMIN_EMAIL e E2E_BOOTSTRAP_ADMIN_PASSWORD em e2e/.env.e2e.",
    )
  }

  await page.goto("/")
  await expect(page).toHaveURL(/\/login$/, { timeout: 30_000 })
  await page.getByRole("button", { name: "Entrar", exact: true }).click()
  await expect(page).toHaveURL(
    /\/realms\/bethel-report\/protocol\/openid-connect\/auth/,
    { timeout: 30_000 },
  )
  await page.locator("#username").fill(email)
  await page.locator("#password").fill(password)
  await page.locator("#kc-login").click()
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible({
    timeout: 30_000,
  })
}

export async function signIn(page: Page, email: string, password: string) {
  const frontendUrl = process.env.E2E_FRONTEND_BASE_URL
  if (!frontendUrl) throw new Error("URL do front-end E2E ausente.")
  await page.goto(frontendUrl)
  await page.getByRole("button", { name: "Entrar", exact: true }).click()
  await page.locator("#username").fill(email)
  await page.locator("#password").fill(password)
  await page.locator("#kc-login").click()
}

export async function loginAsMember(
  page: Page,
  email: string,
  password: string,
) {
  const profile = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/users/me" &&
      response.status() === 200,
    { timeout: 45_000 },
  )
  await signIn(page, email, password)
  const authorization = await (
    await profile
  )
    .request()
    .headerValue("authorization")
  if (!authorization) throw new Error("Token da sessão do membro E2E ausente.")
  await expect(
    page.getByRole("heading", { name: "Postagens", exact: true }),
  ).toBeVisible({ timeout: 30_000 })
  return authorization.replace(/^Bearer\s+/, "")
}

export async function deleteOwnAccount(page: Page, onDeleted: () => void) {
  await page.getByRole("button", { name: "Excluir conta", exact: true }).click()
  await expect(
    page.getByRole("heading", { name: "Excluir sua conta?" }),
  ).toBeVisible()
  const deleted = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/api/users/me/delete" &&
      response.request().method() === "DELETE",
  )
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Excluir conta", exact: true })
    .click()
  expect((await deleted).status()).toBe(204)
  onDeleted()
  await expect(page).toHaveURL(/\/login$/, { timeout: 30_000 })
}
