import type { Page } from "@playwright/test"

export async function selectBethel(page: Page, name: string) {
  await page.getByRole("button", { name: "Bethel", exact: true }).click()
  await page
    .getByRole("combobox", { name: "Buscar Bethel por nome", exact: true })
    .fill(name)
  await page.getByRole("option", { name, exact: true }).click()
}
