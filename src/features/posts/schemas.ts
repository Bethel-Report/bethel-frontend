import { z } from "zod"
import { todayAsCalendarDate } from "@/features/bethels/schemas"
import {
  publicationAudiences,
  publicationTypes,
  type PublicationInput,
} from "./api/publications"

function validRecipientIds(ids: number[]) {
  return (
    ids.length > 0 &&
    ids.length <= 500 &&
    ids.every((id) => Number.isSafeInteger(id) && id > 0)
  )
}

export const publicationFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Informe o título.")
      .max(200, "Use até 200 caracteres."),
    content: z
      .string()
      .trim()
      .min(1, "Informe o conteúdo.")
      .max(50000, "Use até 50.000 caracteres."),
    type: z.enum(publicationTypes),
    activityDate: z.string(),
    bethelId: z.string(),
    audience: z.enum(publicationAudiences),
    targetBethelIds: z.array(z.number()),
    targetUserIds: z.array(z.number()),
    displayFrom: z.string(),
    displayUntil: z.string(),
  })
  .superRefine((values, ctx) => {
    const {
      type,
      activityDate,
      bethelId,
      audience,
      displayFrom,
      displayUntil,
    } = values
    const issue = (field: keyof PublicationFormValues, message: string) =>
      ctx.addIssue({ code: "custom", path: [field], message })

    if (type === "ACTIVITY") {
      if (
        !z.iso.date().safeParse(activityDate).success ||
        activityDate > todayAsCalendarDate()
      ) {
        issue("activityDate", "Informe uma data de realização até hoje.")
      }
      if (audience === "USERS") {
        issue(
          "audience",
          "Selecione todos os bethéis ou bethéis específicos para a atividade.",
        )
      }
    }

    if (
      bethelId &&
      (!/^[1-9]\d*$/.test(bethelId) || !Number.isSafeInteger(Number(bethelId)))
    ) {
      issue("bethelId", "Selecione um Bethel válido.")
    }

    if (audience === "ALL_BETHELS" && bethelId) {
      issue("audience", "Selecione um público para a publicação local.")
    }
    if (
      audience === "BETHELS" &&
      !bethelId &&
      !validRecipientIds(values.targetBethelIds)
    ) {
      issue("targetBethelIds", "Selecione de 1 a 500 bethéis.")
    }
    if (audience === "USERS" && !validRecipientIds(values.targetUserIds)) {
      issue("targetUserIds", "Selecione de 1 a 500 usuários.")
    }

    for (const name of ["displayFrom", "displayUntil"] as const) {
      const value = values[name]
      if (
        value &&
        (!z.iso.datetime({ local: true }).safeParse(value).success ||
          value.endsWith("Z"))
      ) {
        issue(name, "Informe uma data e hora local válidas.")
      }
    }

    if ((type === "ANNOUNCEMENT" || displayUntil) && !displayFrom) {
      issue("displayFrom", "Informe o início da exibição.")
    }
    if (type === "ANNOUNCEMENT" && !displayUntil) {
      issue("displayUntil", "Informe o fim da exibição.")
    } else if (
      displayFrom &&
      displayUntil &&
      comparableTimestamp(displayUntil) <= comparableTimestamp(displayFrom)
    ) {
      issue("displayUntil", "O fim deve ser posterior ao início da exibição.")
    }
  })

export type PublicationFormValues = z.infer<typeof publicationFormSchema>

export function toPublicationInput(
  values: PublicationFormValues,
): PublicationInput {
  const bethelId = values.bethelId ? Number(values.bethelId) : null
  return {
    title: values.title,
    content: values.content,
    type: values.type,
    bethelId,
    activityDate: values.type === "ACTIVITY" ? values.activityDate : null,
    audience: values.audience,
    targetBethelIds:
      values.audience === "BETHELS"
        ? bethelId === null
          ? values.targetBethelIds
          : [bethelId]
        : [],
    targetUserIds: values.audience === "USERS" ? values.targetUserIds : [],
    displayFrom: localTimestamp(values.displayFrom),
    displayUntil: localTimestamp(values.displayUntil),
  }
}

function localTimestamp(value: string) {
  if (!value) return null
  return value.length === 16 ? `${value}:00` : value
}

function comparableTimestamp(value: string) {
  const [seconds, fraction = ""] = (localTimestamp(value) ?? "").split(".")
  return seconds + fraction.padEnd(9, "0")
}
