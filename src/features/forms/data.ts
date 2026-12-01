export type FormRecord = {
  id: number
  title: string
  description: string
  createdAt: string
  responses: number
  status: "Ativo" | "Pendente" | "Inativo"
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" })

export function formatFormDate(value: string) {
  return dateFormatter.format(new Date(`${value}T12:00:00Z`))
}
