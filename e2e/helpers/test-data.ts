import { randomInt, randomUUID } from "node:crypto"
import { expect, type APIRequestContext, type Browser } from "@playwright/test"
import { signIn } from "./auth"

export type Cleanup = {
  defer: (job: (request: APIRequestContext) => Promise<void>) => void
}
export type Bethel = { id: number; name: string }
export type Account = {
  email: string
  password: string
  invitationId?: number
  id?: number
  token?: string
  admitted: boolean
  deleted: boolean
}

export class TestData {
  private readonly keycloakUrl: string
  private readonly clientSecret: string

  constructor(
    private readonly request: APIRequestContext,
    private readonly cleanup: Cleanup,
    private readonly browser: Browser,
  ) {
    const keycloakUrl = process.env.E2E_KEYCLOAK_URL
    const clientSecret = process.env.E2E_KEYCLOAK_ADMIN_CLIENT_SECRET
    if (!keycloakUrl || !clientSecret)
      throw new Error("Configuração Keycloak E2E ausente.")
    this.keycloakUrl = keycloakUrl
    this.clientSecret = clientSecret
  }

  async createBethel(topic: string): Promise<Bethel> {
    const suffix = randomUUID()
    const response = await this.request.post("/api/bethels", {
      data: {
        number: randomInt(1_000_000_000, 2_000_000_000),
        name: `Bethel E2E ${topic} ${suffix}`,
        foundationDate: "2020-01-01",
        city: "Fortaleza",
        address: "Rua Dados E2E, 1",
        email: `bethel.${suffix}@example.com`,
        sponsoringLodge: "Loja E2E",
      },
    })
    expect(response.status()).toBe(201)
    const bethel: Bethel = await response.json()
    this.trackBethel(bethel.id)
    return bethel
  }

  trackBethel(id: number) {
    this.cleanup.defer(async () => {
      const response = await this.request.patch(`/api/bethels/${id}/deactivate`)
      expect(response.status()).toBe(200)
      expect((await response.json()).active).toBe(false)
    })
  }

  trackTransaction(bethelId: number, id: number) {
    this.cleanup.defer(async () => {
      const response = await this.request.delete(
        `/api/bethels/${bethelId}/transactions/${id}`,
      )
      expect([204, 404]).toContain(response.status())
    })
  }

  trackPublication(id: number) {
    this.cleanup.defer(async () => {
      const response = await this.request.delete(`/api/publications/${id}`)
      expect([204, 404]).toContain(response.status())
    })
  }

  async createForm(topic: string) {
    const response = await this.request.post("/api/forms", {
      data: {
        name: `Formulário E2E ${topic} ${randomUUID()}`,
        description: "Dados próprios do cenário E2E",
        referenceYear: new Date().getFullYear(),
        openingDate: "2020-01-01",
        closingDate: "2099-12-31",
        fields: [
          {
            label: "Resposta E2E",
            type: "TEXT",
            required: true,
            section: "Dados",
            displayOrder: 1,
          },
        ],
      },
    })
    expect(response.status()).toBe(201)
    const form: {
      id: number
      name: string
      fields: { id: number; label: string }[]
    } = await response.json()
    this.trackForm(form.id)
    return form
  }

  trackForm(id: number) {
    this.cleanup.defer(async () => {
      const response = await this.request.get(`/api/forms/${id}`)
      expect(response.status()).toBe(200)
      const form = await response.json()
      if (form.status === "PUBLISHED") {
        const closed = await this.request.patch(`/api/forms/${id}/close`)
        expect(closed.status()).toBe(200)
        expect((await closed.json()).status).toBe("CLOSED")
      } else {
        expect(["DRAFT", "CLOSED"]).toContain(form.status)
      }
    })
  }

  trackAccount(topic: string): Account {
    const account: Account = {
      email: `e2e.${topic}.${randomUUID()}@example.com`,
      password: `E2e-${randomUUID()}-Aa1!`,
      admitted: false,
      deleted: false,
    }
    this.cleanup.defer(async () => {
      if (account.deleted) return
      if (account.admitted) {
        if (!account.token) {
          await this.configureIdentity(account)
          account.token = await this.memberToken(account)
        }
        let response = await this.request.delete("/api/users/me/delete", {
          headers: { Authorization: `Bearer ${account.token}` },
        })
        if (response.status() === 401) {
          account.token = await this.memberToken(account)
          response = await this.request.delete("/api/users/me/delete", {
            headers: { Authorization: `Bearer ${account.token}` },
          })
        }
        expect(response.status()).toBe(204)
        account.deleted = true
      } else {
        if (account.invitationId) {
          const response = await this.request.delete(
            `/api/invitations/${account.invitationId}`,
          )
          expect([204, 404]).toContain(response.status())
        }
        const { identity, headers } = await this.identity(account.email)
        if (identity) {
          const response = await this.request.delete(
            `${this.keycloakUrl}/admin/realms/bethel-report/users/${identity.id}`,
            { headers },
          )
          expect(response.status()).toBe(204)
        }
      }
    })
    return account
  }

  async createMember(
    bethel: Bethel,
    role: "MEMBRO_ATIVO" | "CONSELHO_DE_BETHEL" = "MEMBRO_ATIVO",
    topic = "member",
  ): Promise<Account & { id: number }> {
    const account = this.trackAccount(topic)
    const response = await this.request.post("/api/users", {
      data: {
        email: account.email,
        name: `Membro E2E ${randomUUID()}`,
        birthday: "2000-01-01",
        city: "Fortaleza",
        address: "Rua Membro E2E, 1",
        volunteer: false,
        masonicRelationship: false,
        member: true,
        sponsorship: false,
      },
    })
    expect(response.status()).toBe(201)
    account.id = (await response.json()).id
    account.admitted = true
    await this.configureIdentity(account)
    const permission = await this.request.post("/api/permissions", {
      data: { userId: account.id, role, bethelId: bethel.id },
    })
    expect(permission.status()).toBe(201)
    if (!account.id) throw new Error("Membro E2E sem identificador.")
    return account as Account & { id: number }
  }

  private async identity(email: string) {
    const tokenResponse = await this.request.post(
      `${this.keycloakUrl}/realms/bethel-report/protocol/openid-connect/token`,
      {
        form: {
          grant_type: "client_credentials",
          client_id: "bethel-backend-admin",
          client_secret: this.clientSecret,
        },
      },
    )
    expect(tokenResponse.status()).toBe(200)
    const headers = {
      Authorization: `Bearer ${(await tokenResponse.json()).access_token}`,
    }
    const response = await this.request.get(
      `${this.keycloakUrl}/admin/realms/bethel-report/users`,
      {
        params: { email, exact: "true" },
        headers,
      },
    )
    expect(response.status()).toBe(200)
    const users: { id: string; email: string }[] = await response.json()
    return { headers, identity: users.find((user) => user.email === email) }
  }

  private async configureIdentity(account: Account) {
    const { identity, headers } = await this.identity(account.email)
    if (!identity) throw new Error("Identidade temporária E2E não encontrada.")
    const url = `${this.keycloakUrl}/admin/realms/bethel-report/users/${identity.id}`
    const response = await this.request.put(url, {
      headers,
      data: {
        emailVerified: true,
        firstName: "Membro E2E",
        lastName: "Teste",
        requiredActions: [],
      },
    })
    expect(response.status()).toBe(204)
    const password = await this.request.put(`${url}/reset-password`, {
      headers,
      data: { type: "password", value: account.password, temporary: false },
    })
    expect(password.status()).toBe(204)
  }

  private async memberToken(account: Account): Promise<string> {
    const context = await this.browser.newContext()
    try {
      const page = await context.newPage()
      page.setDefaultTimeout(15_000)
      const profile = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === "/api/users/me" &&
          response.status() === 200,
        { timeout: 45_000 },
      )
      await signIn(page, account.email, account.password)
      const authorization = await (
        await profile
      )
        .request()
        .headerValue("authorization")
      if (!authorization)
        throw new Error("Token da conta temporária E2E ausente.")
      return authorization.replace(/^Bearer\s+/, "")
    } finally {
      await context.close()
    }
  }
}
