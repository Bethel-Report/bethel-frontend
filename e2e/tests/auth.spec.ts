import { expect, test } from "@playwright/test"

test("rota protegida redireciona visitante para o login", async ({ page }) => {
  await page.goto("/financas")

  await expect(page).toHaveURL(/\/login$/)
  await expect(
    page.getByRole("heading", { name: "Bem-vinda ao Bethel Report" }),
  ).toBeVisible()
})

test("usuário entra e mantém a sessão ao consultar o próprio perfil", async ({
  page,
}) => {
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

  await expect(page).toHaveURL(/\/realms\/bethel-report\/protocol\/openid-connect\/auth/)
  await page.locator("#username").fill(email)
  await page.locator("#password").fill(password)
  await page.locator("#kc-login").click()

  await expect(
    page.getByRole("heading", { name: "Visão geral" }),
  ).toBeVisible({ timeout: 30_000 })

  await page.getByRole("button", { name: "Menu do usuário" }).click()
  await page.getByRole("menuitem", { name: "Meu perfil" }).click()
  await expect(page.getByRole("region", { name: "Meu perfil" })).toContainText(
    email,
  )
  await expect(page.getByText("Grande Conselho", { exact: true })).toBeVisible()
})
