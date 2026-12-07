import { randomUUID } from "node:crypto"
import { expect } from "@playwright/test"
import { test } from "../helpers/fixtures"

test.setTimeout(180_000)

test("relatórios: solicitação, processamento, entrega e isolamento", async ({
  admin,
  council,
  member,
  data,
  request,
}) => {
  const page = council.page
  const path = `/api/bethels/${council.bethel.id}/report-generations`
  const headers = { Authorization: `Bearer ${council.account.token}` }
  const input = {
    type: "FINANCEIRO",
    format: "PDF",
    periodStart: "2025-02-01",
    periodEnd: "2025-02-28",
  }
  const mailpitUrl = process.env.E2E_MAILPIT_URL
  if (!mailpitUrl) throw new Error("URL do Mailpit E2E ausente.")
  const generations: number[] = []

  await test.step("Prepara movimentações próprias e valida o período na interface", async () => {
    for (const [type, amount] of [
      ["RECEITA", 150.75],
      ["DESPESA", 40.25],
    ] as const) {
      const response = await admin.request.post(
        `/api/bethels/${council.bethel.id}/transactions`,
        {
          data: {
            type,
            amount,
            transactionDate: "2025-02-15",
            description: `Relatório E2E ${randomUUID()}`,
          },
        },
      )
      expect(response.status()).toBe(201)
      data.trackTransaction(council.bethel.id, (await response.json()).id)
    }
    await page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Meu Bethel", exact: true })
      .click()
    await expect(
      page.getByRole("heading", { name: council.bethel.name, exact: true }),
    ).toBeVisible()
    await page
      .getByRole("button", { name: "Exportar relatório", exact: true })
      .click()
    const dialog = page.getByRole("dialog", {
      name: "Exportar relatório do Bethel",
      exact: true,
    })
    await dialog
      .getByRole("button", { name: "Solicitar relatório", exact: true })
      .click()
    await expect(
      dialog.getByText("Selecione o tipo de relatório.", { exact: true }),
    ).toBeVisible()
    await dialog
      .getByRole("combobox", { name: "Tipo de relatório", exact: true })
      .click()
    await page.getByRole("option", { name: "Financeiro", exact: true }).click()
    await dialog
      .getByLabel("Data inicial", { exact: true })
      .fill(input.periodEnd)
    await dialog
      .getByLabel("Data final", { exact: true })
      .fill(input.periodStart)
    await dialog
      .getByRole("button", { name: "Solicitar relatório", exact: true })
      .click()
    await expect(
      dialog.getByText(
        "A data final deve ser igual ou posterior à data inicial.",
        { exact: true },
      ),
    ).toBeVisible()
    const invalid = await admin.request.post(path, {
      headers,
      data: {
        ...input,
        periodStart: input.periodEnd,
        periodEnd: input.periodStart,
      },
    })
    expect(invalid.status()).toBe(400)
    await dialog.getByRole("button", { name: "Cancelar", exact: true }).click()
    const listing = await admin.request.get(path, { headers })
    expect(listing.status()).toBe(200)
    expect((await listing.json()).totalElements).toBe(0)
  })

  for (const [format, label, contentType] of [
    ["PDF", "PDF", "application/pdf"],
    [
      "XLSX",
      "Excel (XLSX)",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
  ] as const) {
    await test.step(`Solicita ${format} e acompanha o processamento real até a entrega`, async () => {
      await page
        .getByRole("button", { name: "Exportar relatório", exact: true })
        .click()
      const dialog = page.getByRole("dialog", {
        name: "Exportar relatório do Bethel",
        exact: true,
      })
      await dialog
        .getByRole("combobox", { name: "Tipo de relatório", exact: true })
        .click()
      await page
        .getByRole("option", { name: "Financeiro", exact: true })
        .click()
      await dialog
        .getByRole("combobox", { name: "Formato", exact: true })
        .click()
      await page.getByRole("option", { name: label, exact: true }).click()
      await dialog
        .getByLabel("Data inicial", { exact: true })
        .fill(input.periodStart)
      await dialog
        .getByLabel("Data final", { exact: true })
        .fill(input.periodEnd)
      const created = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === path &&
          response.request().method() === "POST",
      )
      await dialog
        .getByRole("button", { name: "Solicitar relatório", exact: true })
        .click()
      const response = await created
      expect(response.status()).toBe(201)
      const generation = await response.json()
      generations.push(generation.id)
      expect(generation).toMatchObject({
        bethelId: council.bethel.id,
        requesterId: council.account.id,
        type: input.type,
        format,
        status: "PENDING",
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
      })
      await expect(dialog).toHaveCount(0)
      await expect
        .poll(
          async () => {
            const status = await admin.request.get(`${path}/${generation.id}`, {
              headers,
            })
            expect(status.status()).toBe(200)
            const result = await status.json()
            expect(["PENDING", "PROCESSING", "COMPLETED", "FAILED"]).toContain(
              result.status,
            )
            return {
              status: result.status,
              failureReason: result.failureReason,
            }
          },
          {
            timeout: 60_000,
            intervals: [500, 1_000, 2_000],
            message: `Relatório ${generation.id} deve concluir pelo worker real`,
          },
        )
        .toEqual({ status: "COMPLETED", failureReason: null })
      const downloaded = await admin.request.get(
        `${path}/${generation.id}/download`,
        { headers },
      )
      expect(downloaded.status()).toBe(200)
      expect(downloaded.headers()["content-type"]).toBe(contentType)
      const filename = `relatorio-${generation.id}.${format.toLowerCase()}`
      expect(downloaded.headers()["content-disposition"]).toContain(filename)
      const bytes = await downloaded.body()
      expect(bytes.length).toBeGreaterThan(500)
      if (format === "PDF") {
        expect(bytes.subarray(0, 5).toString()).toBe("%PDF-")
        expect(bytes.toString("latin1").trimEnd().endsWith("%%EOF")).toBe(true)
      } else {
        expect(bytes.subarray(0, 4)).toEqual(
          Buffer.from([0x50, 0x4b, 0x03, 0x04]),
        )
        expect(bytes.includes(Buffer.from("xl/workbook.xml"))).toBe(true)
      }
      let messageId: string | undefined
      let attachmentPart: string | undefined
      await expect
        .poll(
          async () => {
            const messages = await request.get(`${mailpitUrl}/api/v1/messages`)
            expect(messages.status()).toBe(200)
            const result = await messages.json()
            for (const message of result.messages.filter(
              (candidate: { To: { Address: string }[]; Subject: string }) =>
                candidate.To.some(
                  (recipient) => recipient.Address === council.account.email,
                ) &&
                candidate.Subject ===
                  `Relatório FINANCEIRO - Bethel ${council.bethel.id}`,
            )) {
              const detail = await request.get(
                `${mailpitUrl}/api/v1/message/${message.ID}`,
              )
              expect(detail.status()).toBe(200)
              const mail = await detail.json()
              const attachment = mail.Attachments.find(
                (file: { FileName: string }) => file.FileName === filename,
              )
              if (attachment) {
                messageId = message.ID
                attachmentPart = attachment.PartID
                expect(mail.Text).toContain(input.periodStart)
                expect(mail.Text).toContain(input.periodEnd)
                return true
              }
            }
            return false
          },
          {
            timeout: 60_000,
            intervals: [500, 1_000, 2_000],
            message: `Mailpit deve receber ${filename} para a conta temporária`,
          },
        )
        .toBe(true)
      const emailed = await request.get(
        `${mailpitUrl}/api/v1/message/${messageId}/part/${attachmentPart}`,
      )
      expect(emailed.status()).toBe(200)
      expect(await emailed.body()).toEqual(bytes)
    })
  }

  await test.step("Histórico contém as solicitações e outro Bethel não acessa os arquivos", async () => {
    const listing = await admin.request.get(path, { headers })
    expect(listing.status()).toBe(200)
    const history = await listing.json()
    expect(history.totalElements).toBe(2)
    expect(history.content.map((item: { id: number }) => item.id)).toEqual(
      expect.arrayContaining(generations),
    )
    expect(
      history.content.every(
        (item: { status: string }) => item.status === "COMPLETED",
      ),
    ).toBe(true)
    const deniedHeaders = { Authorization: `Bearer ${member.account.token}` }
    await member.page
      .getByRole("navigation", { name: "Navegação principal" })
      .getByRole("link", { name: "Meu Bethel", exact: true })
      .click()
    await expect(
      member.page.getByRole("heading", {
        name: member.bethel.name,
        exact: true,
      }),
    ).toBeVisible()
    await expect(
      member.page.getByRole("button", {
        name: "Exportar relatório",
        exact: true,
      }),
    ).toHaveCount(0)
    for (const suffix of [
      "",
      `/${generations[0]}`,
      `/${generations[0]}/download`,
    ]) {
      expect(
        (
          await admin.request.get(`${path}${suffix}`, {
            headers: deniedHeaders,
          })
        ).status(),
      ).toBe(403)
    }
    expect(
      (
        await admin.request.post(path, { headers: deniedHeaders, data: input })
      ).status(),
    ).toBe(403)
    const otherPath = `/api/bethels/${member.bethel.id}/report-generations`
    expect(
      (await admin.request.post(otherPath, { headers, data: input })).status(),
    ).toBe(403)
    expect(
      (await admin.request.get(`${otherPath}/${generations[0]}`)).status(),
    ).toBe(404)
    const administrative = await admin.request.get(`${path}/${generations[0]}`)
    expect(administrative.status()).toBe(200)
    expect((await administrative.json()).status).toBe("COMPLETED")
  })
})
