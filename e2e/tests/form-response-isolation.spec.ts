import { randomUUID } from "node:crypto"
import { expect } from "@playwright/test"
import { test } from "../helpers/fixtures"

test.setTimeout(150_000)

test("respostas: dois Conselhos acessam e alteram apenas os dados do próprio Bethel", async ({
  admin,
  council,
  otherCouncil,
  data,
}) => {
  const form = await data.createForm("Isolamento")
  expect(
    (await admin.request.patch(`/api/forms/${form.id}/publish`)).status(),
  ).toBe(200)
  const ownText = `Resposta privada ${randomUUID()}`
  const otherText = `Resposta do outro Bethel ${randomUUID()}`
  const ownHeaders = { Authorization: `Bearer ${council.account.token}` }
  const otherHeaders = { Authorization: `Bearer ${otherCouncil.account.token}` }
  const reports: { id: number; text: string }[] = []

  await test.step("Cada Conselho cria um rascunho independente para o mesmo formulário", async () => {
    for (const [headers, text] of [
      [ownHeaders, ownText],
      [otherHeaders, otherText],
    ] as const) {
      const created = await admin.request.post("/api/reports", {
        headers,
        data: { formId: form.id },
      })
      expect(created.status()).toBe(201)
      const report = await created.json()
      reports.push({ id: report.id, text })
      const saved = await admin.request.put(
        `/api/reports/${report.id}/answers`,
        {
          headers,
          data: { answers: [{ fieldId: form.fields[0].id, value: text }] },
        },
      )
      expect(saved.status()).toBe(200)
      expect(await saved.json()).toMatchObject({
        status: "DRAFT",
        answers: [expect.objectContaining({ value: text })],
      })
    }
    expect(reports[0].id).not.toBe(reports[1].id)
  })

  await test.step("Listagem, consulta, gravação e envio respeitam o Bethel da sessão", async () => {
    for (const [index, headers] of [ownHeaders, otherHeaders].entries()) {
      const own = reports[index]
      const foreign = reports[1 - index]
      const list = await admin.request.get("/api/reports", { headers })
      expect(list.status()).toBe(200)
      const items = await list.json()
      expect(items.map((item: { id: number }) => item.id)).toContain(own.id)
      expect(items.map((item: { id: number }) => item.id)).not.toContain(
        foreign.id,
      )
      expect(
        (
          await admin.request.get(`/api/reports/${foreign.id}`, { headers })
        ).status(),
      ).toBe(403)
      expect(
        (
          await admin.request.put(`/api/reports/${foreign.id}/answers`, {
            headers,
            data: {
              answers: [
                { fieldId: form.fields[0].id, value: "Alteração indevida" },
              ],
            },
          })
        ).status(),
      ).toBe(403)
      expect(
        (
          await admin.request.patch(`/api/reports/${foreign.id}/submit`, {
            headers,
          })
        ).status(),
      ).toBe(403)
    }
    for (const [index, headers] of [ownHeaders, otherHeaders].entries()) {
      const preserved = await admin.request.get(
        `/api/reports/${reports[index].id}`,
        { headers },
      )
      expect(preserved.status()).toBe(200)
      expect(await preserved.json()).toMatchObject({
        status: "DRAFT",
        submittedAt: null,
        answers: [expect.objectContaining({ value: reports[index].text })],
      })
    }
  })

  await test.step("Cada Conselho consulta sua resposta na UI e consegue enviá-la", async () => {
    for (const [index, actor] of [council, otherCouncil].entries()) {
      const page = actor.page
      await page.reload()
      await expect(
        page.getByRole("heading", { name: "Postagens", exact: true }),
      ).toBeVisible({ timeout: 30_000 })
      await page
        .getByRole("navigation", { name: "Navegação principal" })
        .getByRole("link", { name: "Formulários", exact: true })
        .click()
      await page
        .getByRole("textbox", {
          name: "Buscar formulários por título ou descrição",
        })
        .fill(form.name)
      await page
        .getByRole("table")
        .getByRole("link", { name: `Responder ${form.name}`, exact: true })
        .click()
      await expect(
        page.getByRole("textbox", { name: form.fields[0].label, exact: true }),
      ).toHaveValue(reports[index].text)
      const submitted = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname ===
            `/api/reports/${reports[index].id}/submit` &&
          response.request().method() === "PATCH",
      )
      await page
        .getByRole("button", { name: "Enviar respostas", exact: true })
        .click()
      expect((await submitted).status()).toBe(200)
      await expect(page.getByText("Enviado", { exact: true })).toBeVisible()
    }
    for (const report of reports) {
      const reviewed = await admin.request.get(`/api/reports/${report.id}`)
      expect(reviewed.status()).toBe(200)
      expect(await reviewed.json()).toMatchObject({
        status: "SUBMITTED",
        answers: [expect.objectContaining({ value: report.text })],
      })
    }
  })
})
