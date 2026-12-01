import { publishedFormsPath, type PublishedForm } from "./published-forms"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiRequest } from "@/shared/api/client"
import {
  usePaginatedList,
  type PageResponse,
} from "@/shared/hooks/use-paginated-list"

export const formStatuses = {
  DRAFT: "Rascunho",
  PUBLISHED: "Publicado",
  CLOSED: "Encerrado",
} as const

export type FormListItem = {
  id: number
  name: string
  description: string | null
  status: keyof typeof formStatuses
  openingDate: string | null
  closingDate: string | null
  openForResponses?: boolean
}

const formsPath = "/api/forms"

type ListedForm = FormListItem | PublishedForm

function toListItem(item: ListedForm): FormListItem {
  return "status" in item ? item : { ...item, status: "PUBLISHED" }
}

export function useForms(
  pageSize: number,
  enabled: boolean,
  publishedOnly: boolean,
) {
  const path = publishedOnly ? publishedFormsPath : formsPath
  const page = usePaginatedList<ListedForm>(path, { pageSize, enabled })
  return { ...page, items: page.items.map(toListItem) }
}

// A API pagina a listagem, mas a busca e o filtro abrangem todos os formulários.
export function useFormsForFiltering(enabled: boolean, publishedOnly: boolean) {
  const path = publishedOnly ? publishedFormsPath : formsPath
  return useQuery({
    queryKey: [path, "all"],
    enabled,
    queryFn: async ({ signal }) => {
      const items: FormListItem[] = []
      const size = 100
      let page = 0
      let totalPages: number
      do {
        const response = await apiRequest<PageResponse<ListedForm>>(
          `${path}?page=${page}&size=${size}`,
          { signal },
        )
        items.push(...response.content.map(toListItem))
        totalPages = response.totalPages
        page++
      } while (page < totalPages)
      return items
    },
  })
}

export type CreateFormInput = Pick<
  FormListItem,
  "name" | "description" | "openingDate" | "closingDate"
> & {
  referenceYear: number
  fields: {
    label: string
    type: "TEXT" | "NUMBER" | "DATE" | "BOOLEAN" | "SELECT"
    required: boolean
    section: string | null
    displayOrder: number
    options?: string[]
    key?: string
    financial?: boolean
    validationRules?: string
  }[]
}

export function useSaveForm(id?: number) {
  const refresh = useRefreshForms()

  return useMutation({
    mutationFn: (input: CreateFormInput) =>
      apiRequest<FormDetails>(
        id === undefined ? formsPath : `${formsPath}/${id}`,
        {
          method: id === undefined ? "POST" : "PUT",
          body: JSON.stringify(input),
        },
      ),
    onSuccess: refresh,
  })
}

export type FormFieldDetails = Omit<
  CreateFormInput["fields"][number],
  "options" | "key" | "validationRules"
> & {
  id: number
  options: string[] | null
  key: string | null
  validationRules: string | null
}

export type FormDetails = FormListItem & {
  referenceYear: number
  version: number
  createdAt: string
  updatedAt: string
  fields: FormFieldDetails[]
}

export function useFormDetails(id: number | undefined) {
  return useQuery({
    queryKey: formDetailKey(id),
    queryFn: ({ signal }) =>
      apiRequest<FormDetails>(`${formsPath}/${id}`, { signal }),
    enabled: id !== undefined,
  })
}

const formDetailKey = (id: number | undefined) =>
  [formsPath, "detail", id] as const

function useRefreshForms() {
  const client = useQueryClient()

  return async (form: FormDetails) => {
    const key = formDetailKey(form.id)
    await client.cancelQueries({ queryKey: key })
    client.setQueryData(key, form)
    await client.invalidateQueries({
      queryKey: [formsPath],
      predicate: ({ queryKey }) => queryKey[1] !== "detail",
    })
  }
}

export type FormMetadata = Omit<CreateFormInput, "fields" | "description">

export function useCloneForm(id: number) {
  const refresh = useRefreshForms()
  return useMutation({
    mutationFn: (input: FormMetadata) =>
      apiRequest<FormDetails>(`${formsPath}/${id}/clone`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: refresh,
  })
}

export function useChangeFormStatus(id: number) {
  const refresh = useRefreshForms()
  return useMutation({
    mutationFn: (action: "publish" | "close") =>
      apiRequest<FormDetails>(`${formsPath}/${id}/${action}`, {
        method: "PATCH",
      }),
    onSuccess: refresh,
  })
}
