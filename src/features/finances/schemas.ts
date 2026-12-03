import { z } from "zod"

export const transactionSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, "Informe a descrição.")
    .max(2000, "Use até 2.000 caracteres."),
  transactionDate: z.iso.date("Informe uma data válida."),
  type: z.enum(["RECEITA", "DESPESA"], {
    error: "Selecione o tipo de movimentação.",
  }),
  amount: z
    .string()
    .trim()
    .regex(
      /^\d{1,17}(?:[,.]\d{1,2})?$/,
      "Informe um valor com até 17 dígitos inteiros e duas casas decimais.",
    )
    .refine(
      (value) => Number(value.replace(",", ".")) >= 0.01,
      "O valor mínimo é R$ 0,01.",
    ),
})

export type TransactionFormValues = z.infer<typeof transactionSchema>
