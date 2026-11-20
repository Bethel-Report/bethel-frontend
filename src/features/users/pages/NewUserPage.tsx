import { UserRoundPlus } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { roleNames } from "@/features/auth/permissions"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/select"
import { Separator } from "@/shared/components/separator"
import { Back } from "@/shared/components/ui/Back"
import { useInviteUser } from "../api/queries"
import { BethelPicker } from "@/features/bethels/components/BethelPicker"
import { UserFormError } from "../components/UserFormError"
import { invitationSchema, memberRoles, roles } from "../schemas"

export function NewUserPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const invitation = useInviteUser()
  const permission = profile?.permission
  const isGrandCouncil = permission?.role === "GRANDE_CONSELHO"
  const form = useForm({
    resolver: zodResolver(invitationSchema),
    defaultValues: {
      email: "",
      bethelId: permission?.bethelId?.toString() ?? "",
    },
  })

  return (
    <section aria-labelledby="new-user-title" className="w-full max-w-[1280px]">
      <Back />
      <Form {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit((values) => {
            invitation.mutate(
              { ...values, bethelId: Number(values.bethelId) },
              {
                onSuccess: () => {
                  toast.success("Convite criado.")
                  navigate("/membros")
                },
              },
            )
          })}
        >
          <Card className="w-full rounded-lg border-border shadow-sm">
            <CardHeader className="p-4 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <UserRoundPlus aria-hidden="true" className="size-5" />
                </div>
                <div>
                  <h2
                    id="new-user-title"
                    className="font-display text-lg font-bold leading-tight tracking-[-0.02em]"
                  >
                    Convidar membro
                  </h2>
                  <p className="text-md text-muted-foreground">
                    Informe o e-mail e o vínculo do novo membro.
                  </p>
                </div>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="space-y-4 p-4 sm:p-6">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel className="text-md">
                      E-mail{" "}
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        autoComplete="email"
                        placeholder="nome@exemplo.com"
                        className="h-11 bg-card shadow-none"
                        disabled={invitation.isPending}
                        required
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex w-full flex-col gap-4 sm:flex-row">
                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem className="w-full">
                      <FormLabel className="text-md">
                        Perfil{" "}
                        <span aria-hidden="true" className="text-destructive">
                          *
                        </span>
                      </FormLabel>
                      <Select
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        disabled={invitation.isPending}
                        required
                      >
                        <FormControl>
                          <SelectTrigger className="mb-0 h-11 bg-card shadow-none">
                            <SelectValue placeholder="Selecione um perfil" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(isGrandCouncil ? roles : memberRoles).map(
                            (role) => (
                              <SelectItem key={role} value={role}>
                                {roleNames[role]}
                              </SelectItem>
                            ),
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="bethelId"
                  render={({ field }) => (
                    <FormItem className="w-full space-y-0">
                      <p className="text-md font-medium">
                        Bethel{" "}
                        <span aria-hidden="true" className="text-destructive">
                          *
                        </span>
                      </p>
                      {isGrandCouncil ? (
                        <BethelPicker
                          value={field.value}
                          onChange={field.onChange}
                          disabled={invitation.isPending}
                        />
                      ) : (
                        <div className="flex min-h-11 items-center rounded-md border border-input bg-card px-3 text-md">
                          {permission?.bethelName ??
                            permission?.bethelId ??
                            "Bethel indisponível"}
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <UserFormError error={invitation.error} />
            </CardContent>
            <Separator />
            <div className="flex flex-col-reverse flex-wrap justify-end gap-2 p-4 sm:flex-row sm:gap-4 sm:p-6">
              <Button asChild variant="outline" className="h-11 px-5">
                <Link to="/membros">Cancelar</Link>
              </Button>
              <Button
                type="submit"
                className="h-11 px-5"
                disabled={invitation.isPending}
              >
                {invitation.isPending ? "Criando convite…" : "Enviar convite"}
              </Button>
            </div>
          </Card>
        </form>
      </Form>
    </section>
  )
}
