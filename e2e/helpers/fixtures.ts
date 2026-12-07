import {
  test as base,
  type APIRequestContext,
  type Browser,
  type Page,
} from "@playwright/test"
import { loginAsBootstrapAdmin, loginAsMember } from "./auth"
import { TestData, type Account, type Bethel, type Cleanup } from "./test-data"

type Admin = { page: Page; request: APIRequestContext }
type Member = { page: Page; account: Account & { id: number }; bethel: Bethel }

async function prepareMember(
  data: TestData,
  browser: Browser,
  role: "MEMBRO_ATIVO" | "CONSELHO_DE_BETHEL",
  provide: (actor: Member) => Promise<void>,
) {
  const bethel = await data.createBethel(
    role === "CONSELHO_DE_BETHEL" ? "Conselho" : "Membro",
  )
  const account = await data.createMember(bethel, role)
  const context = await browser.newContext()
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(15_000)
    account.token = await loginAsMember(page, account.email, account.password)
    await provide({ page, account, bethel })
  } finally {
    await context.close()
  }
}

export const test = base.extend<{
  admin: Admin
  cleanup: Cleanup
  data: TestData
  member: Member
  council: Member
  otherCouncil: Member
}>({
  admin: [
    async ({ page, playwright }, provide) => {
      page.setDefaultTimeout(15_000)
      const profile = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === "/api/users/me" &&
          response.status() === 200,
        { timeout: 45_000 },
      )
      await loginAsBootstrapAdmin(page)
      const authorization = await (
        await profile
      )
        .request()
        .headerValue("authorization")
      if (!authorization) throw new Error("Token administrativo E2E ausente.")
      const request = await playwright.request.newContext({
        baseURL: process.env.E2E_FRONTEND_BASE_URL,
        extraHTTPHeaders: { Authorization: authorization },
        timeout: 15_000,
      })
      try {
        await provide({ page, request })
      } finally {
        await request.dispose()
      }
    },
    { timeout: 60_000 },
  ],
  cleanup: [
    async ({ admin }, provide) => {
      const jobs: ((request: APIRequestContext) => Promise<void>)[] = []
      await provide({ defer: (job) => jobs.push(job) })
      const errors: unknown[] = []
      for (const job of jobs.reverse()) {
        try {
          await job(admin.request)
        } catch (error) {
          errors.push(error)
        }
      }
      if (errors.length)
        throw new AggregateError(errors, "Falha na limpeza dos dados E2E.")
    },
    { timeout: 60_000 },
  ],
  data: async ({ admin, cleanup, browser }, provide) => {
    await provide(new TestData(admin.request, cleanup, browser))
  },
  member: [
    async ({ data, browser }, provide) => {
      await prepareMember(data, browser, "MEMBRO_ATIVO", provide)
    },
    { timeout: 60_000 },
  ],
  otherCouncil: [
    async ({ data, browser }, provide) => {
      await prepareMember(data, browser, "CONSELHO_DE_BETHEL", provide)
    },
    { timeout: 60_000 },
  ],
  council: [
    async ({ data, browser }, provide) => {
      await prepareMember(data, browser, "CONSELHO_DE_BETHEL", provide)
    },
    { timeout: 60_000 },
  ],
})
