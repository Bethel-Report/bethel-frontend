import { z } from "zod"
import type { FormMetadata } from "./api/queries"

const optionalDate = z.union([
  z.literal(""),
  z.iso.date("Informe uma data válida."),
])

export const formMetadataSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Informe o título do formulário.")
      .max(200, "Use até 200 caracteres."),
    description: z.string().trim().max(2000, "Use até 2.000 caracteres."),
    referenceYear: z
      .string()
      .regex(/^-?\d+$/, "Informe um ano inteiro.")
      .refine(
        (year) => Number(year) >= -2147483648 && Number(year) <= 2147483647,
        "Informe um ano de referência válido.",
      ),
    openingDate: optionalDate,
    closingDate: optionalDate,
  })
  .refine(
    ({ openingDate, closingDate }) =>
      !openingDate || !closingDate || closingDate > openingDate,
    {
      path: ["closingDate"],
      message: "A data de encerramento deve ser posterior à abertura.",
    },
  )

export type FormMetadataValues = z.infer<typeof formMetadataSchema>

export function formMetadataDefaults(
  form?: FormMetadata & { description?: string | null },
): FormMetadataValues {
  return {
    name: form?.name ?? "",
    description: form?.description ?? "",
    referenceYear: String(form?.referenceYear ?? new Date().getFullYear()),
    openingDate: form?.openingDate ?? "",
    closingDate: form?.closingDate ?? "",
  }
}

export function toFormMetadata(values: FormMetadataValues): FormMetadata {
  return {
    name: values.name,
    referenceYear: Number(values.referenceYear),
    openingDate: values.openingDate || null,
    closingDate: values.closingDate || null,
  }
}
