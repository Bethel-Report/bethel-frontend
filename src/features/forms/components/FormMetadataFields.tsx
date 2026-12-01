import { useFormContext } from "react-hook-form"
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/components/form"
import { Input } from "@/shared/components/input"
import { Textarea } from "@/shared/components/textarea"
import type { FormMetadataValues } from "../schemas"

const fields = [
  {
    name: "name",
    label: "Título",
    type: "text",
    required: true,
    maxLength: 200,
  },
  {
    name: "referenceYear",
    label: "Ano de referência",
    type: "number",
    required: true,
  },
  { name: "openingDate", label: "Data de abertura", type: "date" },
  { name: "closingDate", label: "Data de encerramento", type: "date" },
] as const

export function FormMetadataFields({
  showDescription = false,
}: {
  showDescription?: boolean
}) {
  const { control } = useFormContext<FormMetadataValues>()

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map(({ name, label, type, ...inputProps }) => (
        <FormField
          key={name}
          control={control}
          name={name}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-md">
                {label}
                {"required" in inputProps && (
                  <>
                    {" "}
                    <span aria-hidden="true" className="text-destructive">
                      *
                    </span>
                  </>
                )}
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  {...inputProps}
                  type={type}
                  className="h-11 bg-card shadow-none"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      ))}
      {showDescription && (
        <FormField
          control={control}
          name="description"
          render={({ field }) => (
            <FormItem className="sm:col-span-2">
              <FormLabel className="text-md">Descrição</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  maxLength={2000}
                  className="min-h-24 bg-card shadow-none"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
    </div>
  )
}
