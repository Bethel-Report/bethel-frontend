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
  await expect(page).toHaveURL(/\/login$/)
  await page.getByRole("button", { name: "Entrar", exact: true }).click()
  await expect(page).toHaveURL(
    /\/realms\/bethel-report\/protocol\/openid-connect\/auth/,
  )
  await page.locator("#username").fill(email)
  await page.locator("#password").fill(password)
  await page.locator("#kc-login").click()
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible({
    timeout: 30_000,
  })
}
