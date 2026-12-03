import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ApiError } from "@/shared/api/client"
import { usePaginatedList } from "@/shared/hooks/use-paginated-list"
import {
  attachmentsPath,
  deleteAttachment,
  deletePublication,
  getPublication,
  publicationsPath,
  savePublication,
  uploadAttachment,
  type Publication,
  type PublicationAttachment,
  type PublicationFilters,
  type PublicationInput,
} from "./publications"

const detailKey = (id: number) => ["publications", "detail", id] as const

export function usePublications(filters: PublicationFilters, pageSize: number) {
  return usePaginatedList<Publication>(publicationsPath, {
    filters,
    pageSize,
  })
}

export function usePublication(id: number, management: boolean) {
  return useQuery({
    queryKey: [...detailKey(id), management],
    queryFn: ({ signal }) => getPublication(id, management, signal),
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: (count, error) =>
      count < 1 && !(error instanceof ApiError && error.status < 500),
  })
}

export function useSavePublication(id?: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: PublicationInput) => savePublication(input, id),
    onSuccess: async (publication) => {
      const key = detailKey(publication.id)
      await client.cancelQueries({ queryKey: key })
      await Promise.all([
        client.invalidateQueries({ queryKey: key }),
        client.invalidateQueries({ queryKey: [publicationsPath] }),
        client.invalidateQueries({
          queryKey: [attachmentsPath(publication.id)],
        }),
      ])
    },
  })
}

export function useDeletePublication(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => deletePublication(id),
    onSuccess: async () => {
      const attachmentKey = [attachmentsPath(id)]
      await Promise.all([
        client.cancelQueries({ queryKey: detailKey(id) }),
        client.cancelQueries({ queryKey: attachmentKey }),
      ])
      client.removeQueries({ queryKey: detailKey(id) })
      client.removeQueries({ queryKey: attachmentKey })
      await client.invalidateQueries({ queryKey: [publicationsPath] })
    },
  })
}

export function useAttachments(id: number, management: boolean) {
  return usePaginatedList<PublicationAttachment>(attachmentsPath(id), {
    filters: { management },
    pageSize: 10,
  })
}

export function useUploadAttachment(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => uploadAttachment(id, file),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: [attachmentsPath(id)] }),
  })
}

export function useDeleteAttachment(id: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (attachmentId: number) => deleteAttachment(id, attachmentId),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: [attachmentsPath(id)] }),
  })
}
