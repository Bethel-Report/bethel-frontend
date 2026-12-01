const dateFormatter = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" })

export function formatFormDate(value: string) {
  return dateFormatter.format(new Date(`${value}T12:00:00Z`))
}
