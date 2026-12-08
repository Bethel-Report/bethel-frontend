import { z } from "zod"

function requiredText(message: string) {
  return z.string().trim().min(1, message).max(255, "Use até 255 caracteres.")
}

export function todayAsCalendarDate() {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, "0")
  const day = String(today.getDate()).padStart(2, "0")
  return `${today.getFullYear()}-${month}-${day}`
}

export const bethelFormSchema = z.object({
  number: z
    .string()
    .trim()
    .regex(/^\d+$/, "Informe um número inteiro maior que zero.")
    .refine(
      (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0,
      "Informe um número inteiro maior que zero.",
    ),
  name: requiredText("Informe o nome do Bethel."),
  foundationDate: z.iso
    .date("Informe uma data de fundação válida.")
    .refine(
      (date) => date <= todayAsCalendarDate(),
      "A data de fundação não pode estar no futuro.",
    ),
  city: requiredText("Informe a cidade."),
  address: requiredText("Informe o endereço."),
  email: requiredText("Informe o e-mail.").pipe(
    z.email("Informe um e-mail válido."),
  ),
  sponsoringLodge: requiredText("Informe a loja patrocinadora."),
})

export type BethelFormValues = z.input<typeof bethelFormSchema>
