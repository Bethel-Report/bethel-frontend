import { zodResolver } from "@hookform/resolvers/zod"
import { Newspaper } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { Link, useNavigate } from "react-router"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { todayAsCalendarDate } from "@/features/bethels/schemas"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/select"
import { Separator } from "@/shared/components/separator"
import { Textarea } from "@/shared/components/textarea"
import { Back } from "@/shared/components/ui/Back"
import {
  publicationAudiences,
  publicationTypes,
  type PublicationDetail,
} from "../api/publications"
import { useSavePublication } from "../api/queries"
import {
  publicationAudienceLabels,
  publicationTypeLabels,
  publicationUrl,
} from "../model"
import {
  publicationFormSchema,
  toPublicationInput,
  type PublicationFormValues,
} from "../schemas"
import {
  PublicationBethelRecipients,
  PublicationUserRecipients,
} from "./PublicationRecipients"

export function PublicationForm({
  publication,
}: {
  publication?: PublicationDetail
}) {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const permission = profile?.permission
  const ownBethel =
    permission?.role === "CONSELHO_DE_BETHEL" ? permission.bethelId : null
  const save = useSavePublication(publication?.id)
  const form = useForm<PublicationFormValues>({
    resolver: zodResolver(publicationFormSchema),
    defaultValues: {
      title: publication?.title ?? "",
      content: publication?.content ?? "",
      type: publication?.type ?? "GUIDANCE",
      bethelId: String(ownBethel ?? ""),
      audience:
        publication?.audience ?? (ownBethel ? "BETHELS" : "ALL_BETHELS"),
      activityDate: publication?.activityDate ?? "",
      targetBethelIds: publication?.targetBethelIds?.map(({ id }) => id) ?? [],
      targetUserIds: publication?.targetUserIds?.map(({ id }) => id) ?? [],
      displayFrom: publication?.displayFrom ?? "",
      displayUntil: publication?.displayUntil ?? "",
    },
  })
  const [type, audience] = useWatch({
    control: form.control,
    name: ["type", "audience"],
  })
  const audiences = publicationAudiences.filter(
    (value) =>
      (ownBethel === null || value !== "ALL_BETHELS") &&
      (type !== "ACTIVITY" || value !== "USERS"),
  )
  const cancelUrl = publication
    ? publicationUrl(publication.id, true)
    : "/postagens"

  async function handleSubmit(values: PublicationFormValues) {
    try {
      const input = toPublicationInput(values)
      if (
        publication?.audience === "BETHELS" &&
        input.audience === "BETHELS" &&
        input.targetBethelIds.length === 1 &&
        input.targetBethelIds[0] === publication.bethelId
      ) {
        input.bethelId = publication.bethelId
      }
      const saved = await save.mutateAsync(input)
      navigate(publicationUrl(saved.id, true), { replace: true })
    } catch (error) {
      const invalidFields = (
        Object.keys(values) as (keyof PublicationFormValues)[]
      ).filter((name) => error instanceof ApiError && error.errors?.[name])
      if (error instanceof ApiError) {
        for (const name of invalidFields) {
          form.setError(name, { message: error.errors?.[name] })
        }
      }
      form.setError("root", {
        message:
          error instanceof ApiError
            ? error.message
            : "Não foi possível salvar a postagem.",
      })
    }
  }

  return (
    <section
      aria-labelledby="publication-form-title"
      className="w-full max-w-[1280px]"
    >
      <Back onBack={() => navigate(cancelUrl)} />
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} noValidate>
          <Card className="w-full rounded-lg border-border shadow-sm">
            <CardHeader className="p-4 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Newspaper aria-hidden="true" className="size-5" />
                </div>
                <div>
                  <h1
                    id="publication-form-title"
                    className="font-display text-lg font-bold leading-tight tracking-[-0.02em]"
                  >
                    {publication ? "Editar postagem" : "Criar postagem"}
                  </h1>
                  <p className="text-md text-muted-foreground">
                    {publication
                      ? "Atualize os dados da publicação."
                      : "Informe os dados da nova publicação."}
                  </p>
                </div>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="space-y-4 p-4 sm:p-6">
              <fieldset
                disabled={form.formState.isSubmitting}
                className="grid gap-4 sm:grid-cols-2"
              >
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel className="text-md">
                        Título{" "}
                        <span aria-hidden="true" className="text-destructive">
                          *
                        </span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          className="h-11 bg-card shadow-none"
                          {...field}
                          maxLength={200}
                          required
                          placeholder="Digite o título da postagem"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel className="text-md">
                        Descrição{" "}
                        <span aria-hidden="true" className="text-destructive">
                          *
                        </span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          className="min-h-32 bg-card shadow-none"
                          placeholder="Descreva a publicação"
                          maxLength={5000}
                          required
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-md">
                        Categoria{" "}
                        <span aria-hidden="true" className="text-destructive">
                          *
                        </span>
                      </FormLabel>
                      <Select
                        value={field.value}
                        disabled={form.formState.isSubmitting}
                        onValueChange={(value) => {
                          field.onChange(value)
                          if (value === "ACTIVITY" && audience === "USERS")
                            form.setValue("audience", "BETHELS")
                        }}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 w-full bg-card shadow-none">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {publicationTypes.map((item) => (
                            <SelectItem key={item} value={item}>
                              {publicationTypeLabels[item]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {type === "ACTIVITY" && (
                  <FormField
                    control={form.control}
                    name="activityDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-md">
                          Data da realização
                        </FormLabel>
                        <FormControl>
                          <Input
                            className="h-11 bg-card shadow-none"
                            {...field}
                            type="date"
                            required
                            max={todayAsCalendarDate()}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name="audience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-md">Público</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={
                          form.formState.isSubmitting || audiences.length === 1
                        }
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 w-full bg-card shadow-none">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {audiences.map((item) => (
                            <SelectItem key={item} value={item}>
                              {ownBethel !== null && item === "BETHELS"
                                ? "Todo o meu Bethel"
                                : ownBethel !== null && item === "USERS"
                                  ? "Usuários do meu Bethel"
                                  : publicationAudienceLabels[item]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {audience === "BETHELS" && ownBethel === null && (
                  <FormField
                    control={form.control}
                    name="targetBethelIds"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <PublicationBethelRecipients
                          ids={field.value}
                          initialTargets={publication?.targetBethelIds}
                          onChange={field.onChange}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                {audience === "USERS" && (
                  <FormField
                    control={form.control}
                    name="targetUserIds"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <PublicationUserRecipients
                          bethelId={ownBethel}
                          ids={field.value}
                          initialTargets={publication?.targetUserIds}
                          onChange={field.onChange}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                {(
                  [
                    { name: "displayFrom", label: "Início da exibição" },
                    { name: "displayUntil", label: "Fim da exibição" },
                  ] as const
                ).map(({ name, label }) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-md">{label}</FormLabel>
                        <FormControl>
                          <Input
                            className="h-11 bg-card shadow-none"
                            {...field}
                            type="datetime-local"
                            value={field.value.slice(0, 23)}
                            step="any"
                            required={type === "ANNOUNCEMENT"}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </fieldset>
              {form.formState.errors.root?.message && (
                <p role="alert" className="text-destructive">
                  {form.formState.errors.root.message}
                </p>
              )}
            </CardContent>
            <Separator />
            <div className="flex flex-col-reverse justify-end gap-2 p-4 sm:flex-row sm:gap-4 sm:p-6">
              <Button asChild variant="outline" className="h-11 px-5">
                <Link to={cancelUrl}>Cancelar</Link>
              </Button>
              <Button
                type="submit"
                className="h-11 px-5"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting
                  ? "Salvando…"
                  : publication
                    ? "Salvar alterações"
                    : "Cadastrar postagem"}
              </Button>
            </div>
          </Card>
        </form>
      </Form>
    </section>
  )
}
