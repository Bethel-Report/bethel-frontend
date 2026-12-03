import { zodResolver } from "@hookform/resolvers/zod"
import { Landmark } from "lucide-react"
import { useForm } from "react-hook-form"
import { Link, useNavigate } from "react-router"
import { ApiError } from "@/shared/api/client"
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
import { Back } from "@/shared/components/ui/Back"
import type { Bethel } from "../api/bethels"
import { useSaveBethel } from "../api/queries"
import {
  bethelFormSchema,
  todayAsCalendarDate,
  type BethelFormValues,
} from "../schemas"

const fields = [
  {
    name: "number",
    label: "Número cadastral",
    type: "number",
    placeholder: "Ex.: 20260007",
  },
  {
    name: "name",
    label: "Nome do Bethel",
    type: "text",
    placeholder: "Ex.: Bethel Estrela do Sertão",
  },
  {
    name: "foundationDate",
    label: "Data de fundação",
    type: "date",
    placeholder: undefined,
  },
  {
    name: "city",
    label: "Cidade",
    type: "text",
    placeholder: "Ex.: Pau dos Ferros",
  },
  {
    name: "address",
    label: "Endereço",
    type: "text",
    placeholder: "Ex.: Rua das Acácias, 120, Centro",
  },
  {
    name: "email",
    label: "E-mail",
    type: "email",
    placeholder: "Ex.: contato@example.com",
  },
  {
    name: "sponsoringLodge",
    label: "Loja patrocinadora",
    type: "text",
    placeholder: "Ex.: Loja Maçônica Luz do Oeste",
  },
] as const

export function BethelForm({ bethel }: { bethel?: Bethel }) {
  const navigate = useNavigate()
  const saveBethel = useSaveBethel(bethel?.id)
  const form = useForm<BethelFormValues>({
    resolver: zodResolver(bethelFormSchema),
    defaultValues: {
      number: bethel ? String(bethel.number) : "",
      name: bethel?.name ?? "",
      foundationDate: bethel?.foundationDate ?? "",
      city: bethel?.city ?? "",
      address: bethel?.address ?? "",
      email: bethel?.email ?? "",
      sponsoringLodge: bethel?.sponsoringLodge ?? "",
    },
  })

  async function handleSubmit(values: BethelFormValues) {
    form.clearErrors()
    try {
      const saved = await saveBethel.mutateAsync({
        ...values,
        number: Number(values.number),
      })
      navigate(`/betheis/${saved.id}`, { replace: true })
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          form.setError("number", {
            message: "Este número já está cadastrado.",
          })
          return
        }
        const invalidFields = fields.filter(({ name }) => error.errors?.[name])
        for (const { name } of invalidFields) {
          form.setError(name, { message: error.errors?.[name] })
        }
        if (invalidFields.length) return
      }
      form.setError("root", {
        message:
          error instanceof ApiError
            ? error.message
            : "Não foi possível salvar o Bethel.",
      })
    }
  }

  return (
    <section
      aria-labelledby="bethel-form-title"
      className="w-full max-w-[1280px]"
    >
      <Back />
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
          <Card className="w-full rounded-lg border-border shadow-sm">
            <CardHeader className="p-4 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Landmark aria-hidden="true" className="size-5" />
                </div>
                <h1
                  id="bethel-form-title"
                  className="font-display text-lg font-bold"
                >
                  {bethel ? "Editar bethel" : "Criar bethel"}
                </h1>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="p-4 sm:p-6">
              <fieldset
                disabled={form.formState.isSubmitting}
                className="grid gap-4 sm:grid-cols-2"
              >
                {fields.map(({ name, label, type, placeholder }) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-md">
                          {label}{" "}
                          <span aria-hidden="true" className="text-destructive">
                            *
                          </span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            required
                            type={type}
                            placeholder={bethel ? undefined : placeholder}
                            min={type === "number" ? 1 : undefined}
                            max={
                              type === "date"
                                ? todayAsCalendarDate()
                                : undefined
                            }
                            maxLength={
                              type === "text" || type === "email"
                                ? 255
                                : undefined
                            }
                            className="h-11 bg-card shadow-none"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </fieldset>
              {form.formState.errors.root?.message && (
                <p role="alert" className="mt-4 text-destructive">
                  {form.formState.errors.root.message}
                </p>
              )}
            </CardContent>
            <Separator />
            <div className="flex flex-col-reverse justify-end gap-2 p-4 sm:flex-row sm:gap-4 sm:p-6">
              <Button asChild variant="outline" className="h-11 px-5">
                <Link to={bethel ? `/betheis/${bethel.id}` : "/betheis"}>
                  Cancelar
                </Link>
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="h-11 px-5"
              >
                {form.formState.isSubmitting
                  ? "Salvando…"
                  : bethel
                    ? "Salvar alterações"
                    : "Cadastrar bethel"}
              </Button>
            </div>
          </Card>
        </form>
      </Form>
    </section>
  )
}
