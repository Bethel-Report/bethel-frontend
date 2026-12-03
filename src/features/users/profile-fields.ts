export const profileFields = [
  { name: "name", label: "Nome completo", type: "text" },
  { name: "email", label: "E-mail", type: "email" },
  { name: "birthday", label: "Data de nascimento", type: "date" },
  { name: "city", label: "Cidade", type: "text" },
  { name: "address", label: "Endereço", type: "text" },
] as const

export const profileFlags = [
  { name: "volunteer", label: "Voluntariado" },
  { name: "masonicRelationship", label: "Vínculo maçônico" },
  { name: "member", label: "É membro" },
  { name: "sponsorship", label: "Patrocínio" },
] as const
