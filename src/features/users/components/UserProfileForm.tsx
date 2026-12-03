import { LockKeyhole, Pencil } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Button } from "@/shared/components/button"
import { Card, CardContent, CardHeader } from "@/shared/components/card"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/components/form"
import { Input } from "@/shared/components/input"
import { Separator } from "@/shared/components/separator"
import { useSaveUser } from "../api/queries"
import type { User } from "../api/users"
import { userSchema } from "../schemas"
import { UserFormError } from "./UserFormError"
import { profileFields, profileFlags } from "../profile-fields"

export function UserProfileForm({
  user,
  onSaved,
  onCancel,
  isOwnProfile = false,
}: {
  user: User
  onSaved: () => void
  onCancel: () => void
  isOwnProfile?: boolean
}) {
  const save = useSaveUser(user.id)
  const form = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: user,
  })

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit((values) => {
          save.mutate({ ...values, email: user.email }, { onSuccess: onSaved })
        })}
      >
        <Card className="w-full rounded-lg border-border shadow-sm">
          <CardHeader className="p-4 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <Pencil aria-hidden="true" className="size-5" />
              </div>
              <div>
                <h1
                  id="edit-user-title"
                  className="font-display text-lg font-bold leading-tight tracking-[-0.02em]"
                >
                  {isOwnProfile ? "Editar perfil" : "Editar membro"}
                </h1>
                <p className="text-md text-muted-foreground">
                  {isOwnProfile
                    ? "Atualize seus dados cadastrais."
                    : `Atualize os dados cadastrais de ${user.name}.`}
                </p>
              </div>
            </div>
          </CardHeader>
          <Separator />
          <CardContent className="space-y-4 p-4 sm:p-6">
            <fieldset
              disabled={save.isPending}
              className="grid gap-4 sm:grid-cols-2"
            >
              {profileFields.map(({ name, label, type }) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem
                      className={
                        name === "address" ? "sm:col-span-2" : undefined
                      }
                    >
                      <FormLabel className="flex flex-wrap items-center gap-x-2 text-md">
                        {label}
                        {name === "email" ? (
                          <span
                            aria-hidden="true"
                            className="inline-flex items-center gap-1 text-sm font-normal text-muted-foreground"
                          >
                            <LockKeyhole className="size-3.5" />
                            Somente leitura
                          </span>
                        ) : (
                          <span aria-hidden="true" className="text-destructive">
                            *
                          </span>
                        )}
                      </FormLabel>
                      <FormControl>
                        <Input
                          type={type}
                          className={
                            name === "email"
                              ? "h-11 bg-muted text-muted-foreground shadow-none"
                              : "h-11 bg-card shadow-none"
                          }
                          readOnly={name === "email"}
                          required={name !== "email"}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
              <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
                {profileFlags.map(({ name, label }) => (
                  <label key={name} className="flex items-center gap-2">
                    <input type="checkbox" {...form.register(name)} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <UserFormError error={save.error} />
          </CardContent>
          <Separator />
          <div className="flex flex-col-reverse flex-wrap justify-end gap-2 p-4 sm:flex-row sm:gap-4 sm:p-6">
            <Button
              type="button"
              variant="outline"
              className="h-11 px-5"
              disabled={save.isPending}
              onClick={onCancel}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="h-11 px-5"
              disabled={save.isPending}
            >
              {save.isPending ? "Salvando…" : "Salvar cadastro"}
            </Button>
          </div>
        </Card>
      </form>
    </Form>
  )
}
