import { roleNames } from "@/features/auth/permissions"
import type { Role } from "@/features/auth/types"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/select"

export function RoleField({
  value,
  onChange,
  roles,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  roles: Role[]
  disabled?: boolean
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger aria-label="Perfil" className="h-11 bg-card shadow-none">
        <SelectValue placeholder="Selecione um perfil" />
      </SelectTrigger>
      <SelectContent>
        {roles.map((role) => (
          <SelectItem key={role} value={role}>
            {roleNames[role]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
