import { zodResolver } from "@hookform/resolvers/zod"
import { FileDown } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/dialog"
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
import {
  requestReportGeneration,
  type ReportGenerationInput,
} from "../api/report-generations"

const schema = z
  .object({
    type: z.enum(["FINANCEIRO", "MEMBROS", "FORMULARIOS"], {
      error: "Selecione o tipo de relatório.",
    }),
    format: z.enum(["PDF", "XLSX"]),
    periodStart: z.iso.date("Informe uma data inicial válida."),
    periodEnd: z.iso.date("Informe uma data final válida."),
  })
  .refine(({ periodStart, periodEnd }) => periodStart <= periodEnd, {
    path: ["periodEnd"],
    message: "A data final deve ser igual ou posterior à data inicial.",
  })

const selectFields = [
  {
    name: "type",
    label: "Tipo de relatório",
    options: {
      FINANCEIRO: "Financeiro",
      MEMBROS: "Membros",
      FORMULARIOS: "Formulários",
    },
  },
  {
    name: "format",
    label: "Formato",
    options: { PDF: "PDF", XLSX: "Excel (XLSX)" },
  },
] as const

const dateFields = [
  { name: "periodStart", label: "Data inicial" },
  { name: "periodEnd", label: "Data final" },
] as const

export function BethelReportDialog({ bethelId }: { bethelId: number }) {
  const [open, setOpen] = useState(false)
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { format: "PDF", periodStart: "", periodEnd: "" },
  })
  const { isSubmitting, errors } = form.formState

  async function submit(input: ReportGenerationInput) {
    try {
      await requestReportGeneration(bethelId, input)
      setOpen(false)
      toast.success("Relatório solicitado.", {
        description: "Você receberá o arquivo por e-mail após o processamento.",
      })
    } catch (error) {
      if (error instanceof ApiError) {
        for (const { name } of [...selectFields, ...dateFields]) {
          const message = error.errors?.[name]
          if (message) form.setError(name, { message })
        }
      }

      form.setError("root", {
        message:
          error instanceof ApiError
            ? error.message
            : "Não foi possível solicitar o relatório. Tente novamente.",
      })
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) return
        if (next) form.reset()
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="h-11 px-5">
          <FileDown aria-hidden="true" className="size-5" />
          Exportar relatório
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Exportar relatório do Bethel</DialogTitle>
          <DialogDescription>
            O relatório será enviado ao seu e-mail após o processamento.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(submit)}
            noValidate
            className="space-y-4"
          >
            <fieldset disabled={isSubmitting} className="space-y-4">
              {selectFields.map(({ name, label, options }) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{label}</FormLabel>
                      <Select
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        disabled={isSubmitting}
                        required
                      >
                        <FormControl>
                          <SelectTrigger ref={field.ref} onBlur={field.onBlur}>
                            <SelectValue placeholder="Selecione o tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(options).map(([value, text]) => (
                            <SelectItem key={value} value={value}>
                              {text}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
              <div className="grid gap-4 sm:grid-cols-2">
                {dateFields.map(({ name, label }) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name}
                    render={({ field }) => (
                      <FormItem className="min-w-0">
                        <FormLabel>{label}</FormLabel>
                        <FormControl>
                          <Input type="date" required {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </fieldset>
            {errors.root?.message && (
              <p role="alert" className="text-destructive">
                {errors.root.message}
              </p>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  Cancelar
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Solicitando…" : "Solicitar relatório"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
