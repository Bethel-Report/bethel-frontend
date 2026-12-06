import { expect, test } from "@playwright/test"
import { loginAsBootstrapAdmin } from "../helpers/auth"

test("Grande Conselho acessa rotas permitidas e recebe 403 em recurso restrito", async ({
  page,
}) => {
  await loginAsBootstrapAdmin(page)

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
  if (!authorization)
    throw new Error("Token de autenticação ausente na requisição.")

  const deniedStatus = await page.evaluate(async (token) => {
    const response = await fetch("/api/forms/published", {
      headers: { Authorization: token },
    })
    return response.status
  }, authorization)

  expect(deniedStatus).toBe(403)
})
