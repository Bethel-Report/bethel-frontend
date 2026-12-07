import { expect, type Locator, type Page, type Route } from "@playwright/test"

export async function recoverListing(
  page: Page,
  path: string,
  open: () => Promise<void>,
  region: Locator,
) {
  const matches = (url: URL) => url.pathname === path
  const fail = async (route: Route) => {
    if (route.request().method() !== "GET") return route.continue()
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Falha transitória controlada pelo teste E2E",
      }),
    })
  }
  await page.route(matches, fail)
  try {
    await open()
    await expect(region.getByRole("alert")).toBeVisible({ timeout: 20_000 })
    await expect(
      region.getByRole("button", { name: "Tentar novamente", exact: true }),
    ).toBeEnabled()
  } finally {
    await page.unroute(matches, fail)
  }
  const recovered = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === path &&
      response.status() === 200 &&
      response.request().method() === "GET",
  )
  await region
    .getByRole("button", { name: "Tentar novamente", exact: true })
    .click()
  expect((await recovered).status()).toBe(200)
  await expect(region.getByRole("alert")).toHaveCount(0)
}

export async function filterListing(
  page: Page,
  path: string,
  parameter: string,
  input: Locator,
  value: string,
) {
  const filtered = page.waitForResponse((response) => {
    const url = new URL(response.url())
    return (
      url.pathname === path &&
      url.searchParams.get(parameter) === value &&
      response.request().method() === "GET"
    )
  })
  await input.fill(value)
  expect((await filtered).status()).toBe(200)
}

export async function checkPagination(
  region: Locator,
  navigation: string,
  items: Locator,
  expected: string[],
  pageSize?: number,
) {
  const pagination = region.getByRole("navigation", {
    name: navigation,
    exact: true,
  })
  await expect(
    pagination.getByRole("button", { name: "Página anterior" }),
  ).toBeDisabled()
  if (pageSize) {
    await expect(
      region.getByText(new RegExp(`de ${expected.length} registros$`)),
    ).toBeVisible()
    await expect(items).toHaveCount(pageSize)
  }
  const observed = new Set<string>()
  let previous: string[] = []
  for (let index = 0; index < 10; index++) {
    await expect(items).not.toHaveCount(0)
    if (index > 0)
      await expect.poll(() => items.allTextContents()).not.toEqual(previous)
    previous = await items.allTextContents()
    previous.forEach((value) => observed.add(value.trim()))
    if (
      await pagination
        .getByRole("button", { name: "Próxima página" })
        .isDisabled()
    )
      break
    await pagination.getByRole("button", { name: "Próxima página" }).click()
  }
  expect([...observed].sort()).toEqual([...expected].sort())
  await expect(
    pagination.getByRole("button", { name: "Próxima página" }),
  ).toBeDisabled()
  await expect(
    pagination.getByRole("button", { name: "Página anterior" }),
  ).toBeEnabled()
  await pagination.getByRole("button", { name: "Página anterior" }).click()
  await expect.poll(() => items.allTextContents()).not.toEqual(previous)
}
