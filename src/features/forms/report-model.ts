import type { FormReport, ReportAnswer } from "./api/reports"
import { formatFormDate } from "./data"

export const reportStatuses = {
  DRAFT: "Rascunho",
  SUBMITTED: "Enviado",
  REOPENED: "Reaberto",
} as const satisfies Record<FormReport["status"], string>

const dateTime = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
})

export function formatReportDate(value: string) {
  return dateTime.format(new Date(value))
}

export function formatReportAnswer({ value, fieldType }: ReportAnswer) {
  if (!value?.trim()) return "Sem resposta"
  if (fieldType === "BOOLEAN") {
    const normalized = value.toLowerCase()
    if (normalized === "true") return "Sim"
    if (normalized === "false") return "Não"
  }
  if (fieldType === "DATE") return formatFormDate(value)
  return value
}
