import { expect, test } from "@playwright/test"

test("Grande Conselho acessa rotas permitidas e recebe 403 em recurso restrito", async ({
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

  await expect(page).toHaveURL(
    /\/realms\/bethel-report\/protocol\/openid-connect\/auth/,
  )
  await page.locator("#username").fill(email)
  await page.locator("#password").fill(password)
  await page.locator("#kc-login").click()

  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible({
    timeout: 30_000,
  })

  const allowedResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/forms?") &&
      response.request().method() === "GET",
  )
  await page.getByRole("link", { name: "Formulários" }).click()
  const allowedResponse = await allowedResponsePromise

  await expect(page.getByRole("heading", { name: "Formulários" })).toBeVisible()
  expect(allowedResponse.status()).toBe(200)

  const authorization = await allowedResponse
    .request()
    .headerValue("authorization")
  expect(authorization).toMatch(/^Bearer\s.+$/)

  const deniedStatus = await page.evaluate(async (token) => {
    const response = await fetch("/api/forms/published", {
      headers: { Authorization: token },
    })
    return response.status
  }, authorization)

  expect(deniedStatus).toBe(403)
})
