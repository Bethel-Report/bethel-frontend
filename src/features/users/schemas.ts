import { z } from "zod"
import { roleNames } from "@/features/auth/permissions"
import { admissionSchema } from "@/features/auth/schemas"
import type { Role } from "@/features/auth/types"

export const roles = Object.keys(roleNames) as Role[]
export const memberRoles = roles.filter(
  (role) => role === "MEMBRO_ATIVO" || role === "MEMBRO_DE_MAIORIDADE",
)

const email = z.string().trim().pipe(z.email("Informe um e-mail válido."))
const role = z.enum(roles, "Selecione um perfil.")
const bethel = z
  .string()
  .refine(
    (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0,
    "Selecione um Bethel.",
  )

export const userSchema = admissionSchema.extend({ email })

export const invitationSchema = z.object({ email, role, bethelId: bethel })

export const permissionSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("GRANDE_CONSELHO"), bethelId: z.string() }),
  z.object({
    role: z.enum([
      "CONSELHO_DE_BETHEL",
      "MEMBRO_ATIVO",
      "MEMBRO_DE_MAIORIDADE",
    ]),
    bethelId: bethel,
  }),
])
