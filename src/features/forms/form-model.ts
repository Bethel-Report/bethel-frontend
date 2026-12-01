import { ApiError } from "@/shared/api/client"
import type { FormFieldDetails } from "./api/queries"
import { apiFieldTypes, type Section } from "./hooks/model"

export function formErrorMessage(error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : "Não foi possível salvar o formulário."
  const details =
    error instanceof ApiError ? Object.values(error.errors ?? {}) : []
  return [...new Set([message, ...details])].join(" ")
}

export function groupFormFields(fields: FormFieldDetails[]) {
  const sections: { name: string | null; fields: FormFieldDetails[] }[] = []
  for (const field of [...fields].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  )) {
    const last = sections.at(-1)
    if (last && last.name === field.section) {
      last.fields.push(field)
    } else {
      sections.push({ name: field.section, fields: [field] })
    }
  }
  return sections
}

export function toEditorSections(fields: FormFieldDetails[]): Section[] {
  return groupFormFields(fields).map(({ name, fields }) => ({
    id: String(fields[0].id),
    name: name ?? "",
    description: "",
    fields: fields.map((field) => ({
      id: String(field.id),
      name: field.label,
      type: apiFieldTypes.find(({ apiType }) => apiType === field.type)!.value,
      required: field.required,
      options: (field.options ?? []).map((value, index) => ({
        id: String(index),
        value,
      })),
      key: field.key ?? undefined,
      financial: field.financial,
      validationRules: field.validationRules ?? undefined,
    })),
  }))
}

export function parseFormId(id: string | undefined) {
  const number = Number(id)
  return /^\d+$/.test(id ?? "") && Number.isSafeInteger(number) && number > 0
    ? number
    : undefined
}
