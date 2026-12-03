import { useQuery } from "@tanstack/react-query"
import { apiRequest } from "@/shared/api/client"
import type { FormFieldDetails, FormMetadata } from "./queries"

export const publishedFormsPath = "/api/forms/published"

export type PublishedForm = FormMetadata & {
  id: number
  description: string | null
  openForResponses: boolean
}

export type PublishedFormDetails = {
  form: PublishedForm
  fields: FormFieldDetails[]
}

export function usePublishedForm(id: number | undefined) {
  return useQuery({
    queryKey: [publishedFormsPath, id],
    queryFn: ({ signal }) =>
      apiRequest<PublishedFormDetails>(`${publishedFormsPath}/${id}`, {
        signal,
      }),
    enabled: id !== undefined,
  })
}
