export const fieldTypes = [
  { value: "text", label: "Texto curto" },
  { value: "textarea", label: "Texto longo" },
  { value: "number", label: "Número" },
  { value: "checkbox", label: "Múltipla escolha" },
  { value: "radio", label: "Única escolha" },
] as const

export const apiFieldTypes = [
  { value: "text", label: "Texto", apiType: "TEXT" },
  { value: "number", label: "Número", apiType: "NUMBER" },
  { value: "date", label: "Data", apiType: "DATE" },
  { value: "boolean", label: "Sim ou não", apiType: "BOOLEAN" },
  { value: "select", label: "Seleção única", apiType: "SELECT" },
] as const

export type FieldType =
  (typeof fieldTypes)[number]["value"] | (typeof apiFieldTypes)[number]["value"]

export type FieldOption = {
  id: string
  value: string
}

export type Field = {
  id: string
  name: string
  type: FieldType
  required: boolean
  options: FieldOption[]
  key?: string
  financial?: boolean
  validationRules?: string
}

export type Section = {
  id: string
  name: string
  description: string
  fields: Field[]
}

export function isChoiceField(type: FieldType) {
  return type === "checkbox" || type === "radio" || type === "select"
}
