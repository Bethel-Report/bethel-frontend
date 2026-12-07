import { randomUUID } from "node:crypto"
import { expect } from "@playwright/test"
import { test } from "../helpers/fixtures"

test.setTimeout(150_000)

test("notificações: recebimento, leitura, contador e isolamento", async ({
  admin,
  member,
  council,
  data,
}) => {
  const page = member.page
  const headers = { Authorization: `Bearer ${member.account.token}` }
  const otherHeaders = { Authorization: `Bearer ${council.account.token}` }
  const publications: number[] = []
  const notifications: {
    id: number
    userNotificationId: number
    title: string
  }[] = []
  const counter = page.getByRole("button", {
    name: /^Notificações(?: \(\d+ não lidas\))?$/,
  })

  async function markRead(
    userNotificationId: number,
    click: () => Promise<void>,
  ) {
    const marked = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname ===
          `/api/notifications/${userNotificationId}/read` &&
        response.request().method() === "PATCH",
    )
    const counted = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname ===
          "/api/notifications/unread-count" &&
        response.request().method() === "GET",
    )
    await click()
    const response = await marked
    expect(response.status()).toBe(200)
    const notification = await response.json()
    expect(notification.seen).toBe(true)
    expect(notification.readAt).toEqual(expect.any(String))
    const count = await counted
    expect(count.status()).toBe(200)
    const unread: number = await count.json()
    await expect(counter).toHaveAttribute(
      "aria-label",
      unread > 0 ? `Notificações (${unread} não lidas)` : "Notificações",
    )
    return notification
  }

  await test.step("Publicações reais geram notificações exclusivas para o destinatário", async () => {
    for (let index = 0; index < 2; index++) {
      const title = `Aviso E2E ${index + 1} ${randomUUID()}`
      const created = await admin.request.post("/api/publications", {
        data: {
          title,
          content: "Publicação reservada ao cenário de notificações",
          type: "GUIDANCE",
          activityDate: null,
          bethelId: null,
          audience: "USERS",
          displayFrom: null,
          displayUntil: null,
          targetBethelIds: [],
          targetUserIds: [member.account.id],
        },
      })
      expect(created.status()).toBe(201)
      const publication = await created.json()
      publications.push(publication.id)
      data.trackPublication(publication.id)
      const listed = await admin.request.get("/api/notifications", {
        headers,
        params: { size: 100 },
      })
      expect(listed.status()).toBe(200)
      const notification = (await listed.json()).content.find(
        (item: { sourceType: string; resourceId: number }) =>
          item.sourceType === "PUBLICATION" &&
          item.resourceId === publication.id,
      )
      expect(notification).toMatchObject({
        title: `Nova publicação: ${title}`,
        seen: false,
        readAt: null,
        userNotificationId: expect.any(Number),
      })
      notifications.push(notification)
    }
    await page.reload()
    await expect(
      page.getByRole("heading", { name: "Postagens", exact: true }),
    ).toBeVisible({ timeout: 30_000 })
    await expect(counter).toHaveAttribute(
      "aria-label",
      /^Notificações \(\d+ não lidas\)$/,
    )
  })

  await test.step("Outro usuário não recebe nem consegue consultar ou marcar a notificação", async () => {
    const listed = await admin.request.get("/api/notifications", {
      headers: otherHeaders,
      params: { size: 100 },
    })
    expect(listed.status()).toBe(200)
    const other = await listed.json()
    expect(
      other.content.some(
        (item: { sourceType: string; resourceId: number }) =>
          item.sourceType === "PUBLICATION" &&
          publications.includes(item.resourceId),
      ),
    ).toBe(false)
    for (const notification of notifications) {
      const url = `/api/notifications/${notification.userNotificationId}`
      expect(
        (await admin.request.get(url, { headers: otherHeaders })).status(),
      ).toBe(403)
      expect(
        (
          await admin.request.patch(`${url}/read`, { headers: otherHeaders })
        ).status(),
      ).toBe(403)
      const preserved = await admin.request.get(url, { headers })
      expect(preserved.status()).toBe(200)
      expect(await preserved.json()).toMatchObject({
        seen: false,
        readAt: null,
      })
    }
  })

  await test.step("Sino apresenta as notificações e permite marcar a primeira como lida", async () => {
    await counter.click()
    const menu = page.getByRole("dialog", {
      name: "Notificações recentes",
      exact: true,
    })
    for (const notification of notifications) {
      const item = menu
        .getByRole("listitem")
        .filter({ hasText: notification.title })
      await expect(item.getByText("Não lida", { exact: true })).toBeVisible()
    }
    const first = menu
      .getByRole("listitem")
      .filter({ hasText: notifications[0].title })
    await markRead(notifications[0].userNotificationId, () =>
      first.getByRole("button").click(),
    )
    await expect(first.getByText("Não lida", { exact: true })).toHaveCount(0)
    await expect(first.getByRole("button")).toHaveAttribute(
      "aria-disabled",
      "true",
    )
    await menu
      .getByRole("link", { name: "Ver todas as notificações", exact: true })
      .click()
    await expect(menu).toHaveCount(0)
  })

  await test.step("Página completa permite ler a segunda e persiste o estado após recarregar", async () => {
    const region = page.getByRole("region", {
      name: "Notificações",
      exact: true,
    })
    await expect(page).toHaveURL(/\/notificacoes$/)
    const first = region
      .getByRole("listitem")
      .filter({ hasText: notifications[0].title })
    const second = region
      .getByRole("listitem")
      .filter({ hasText: notifications[1].title })
    await expect(
      first.getByRole("heading", { name: notifications[0].title, exact: true }),
    ).toBeVisible()
    await expect(
      first.getByRole("button", { name: "Marcar como lida", exact: true }),
    ).toHaveCount(0)
    await expect(second.getByText("Não lida", { exact: true })).toBeVisible()
    await markRead(notifications[1].userNotificationId, () =>
      second
        .getByRole("button", { name: "Marcar como lida", exact: true })
        .click(),
    )
    await expect(second.getByText("Não lida", { exact: true })).toHaveCount(0)
    await expect(
      second.getByRole("button", { name: "Marcar como lida", exact: true }),
    ).toHaveCount(0)
    await page.reload()
    await expect(
      page.getByRole("heading", { name: "Postagens", exact: true }),
    ).toBeVisible({ timeout: 30_000 })
    await page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Notificações", exact: true })
      .click()
    for (const notification of notifications) {
      const item = region
        .getByRole("listitem")
        .filter({ hasText: notification.title })
      await expect(
        item.getByRole("heading", { name: notification.title, exact: true }),
      ).toBeVisible()
      await expect(item.getByText("Não lida", { exact: true })).toHaveCount(0)
      await expect(
        item.getByRole("button", { name: "Marcar como lida", exact: true }),
      ).toHaveCount(0)
    }
    const persisted = await admin.request.get(
      `/api/notifications/${notifications[1].userNotificationId}`,
      { headers },
    )
    expect(persisted.status()).toBe(200)
    const stored = await persisted.json()
    expect(stored).toMatchObject({ seen: true, readAt: expect.any(String) })
    const repeated = await admin.request.patch(
      `/api/notifications/${notifications[1].userNotificationId}/read`,
      { headers },
    )
    expect(repeated.status()).toBe(200)
    expect(await repeated.json()).toMatchObject({
      seen: true,
      readAt: stored.readAt,
    })
  })
})
