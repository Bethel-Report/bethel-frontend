import { useState } from "react"
import { hashKey, useQuery } from "@tanstack/react-query"
import { apiRequest } from "@/shared/api/client"

export type PageResponse<T> = {
  content: T[]
  number: number
  size: number
  totalElements: number
  totalPages: number
}

type PaginatedListOptions = {
  filters?: Record<string, string | number | boolean | undefined>
  pageSize: number
  enabled?: boolean
  queryScope?: number
}

export function usePaginatedList<
  T,
  TPage extends PageResponse<T> = PageResponse<T>,
>(
  endpoint: string,
  { filters, pageSize, enabled = true, queryScope }: PaginatedListOptions,
) {
  const scope = hashKey([endpoint, filters, pageSize, queryScope])
  const [pagination, setPagination] = useState({ scope, page: 1 })
  const page = pagination.scope === scope ? pagination.page : 1

  const query = useQuery({
    enabled,
    queryKey: [
      endpoint,
      filters,
      pageSize,
      page,
      ...(queryScope === undefined ? [] : [queryScope]),
    ],
    queryFn: ({ signal }) => {
      const [path, search] = endpoint.split("?", 2)
      const params = new URLSearchParams(search)
      for (const [name, value] of Object.entries(filters ?? {})) {
        if (value !== undefined) params.set(name, String(value))
      }
      params.set("page", String(page - 1))
      params.set("size", String(pageSize))

      return apiRequest<TPage>(`${path}?${params}`, { signal })
    },
  })

  const result = query.data
  const items = result?.content ?? []
  const totalPages = Math.max(1, result?.totalPages ?? 0)
  const currentPage = result ? result.number + 1 : page
  const offset = result ? result.number * result.size : (page - 1) * pageSize

  const validPage =
    query.isSuccess && !query.isFetching ? Math.min(page, totalPages) : page
  if (pagination.scope !== scope || validPage !== page) {
    setPagination({ scope, page: validPage })
  }

  return {
    data: result,
    items,
    currentPage,
    totalPages,
    offset,
    firstItem: items.length === 0 ? 0 : offset + 1,
    lastItem: items.length === 0 ? 0 : offset + items.length,
    totalItems: result?.totalElements ?? 0,
    setPage(nextPage: number) {
      if (
        Number.isInteger(nextPage) &&
        nextPage >= 1 &&
        nextPage <= totalPages
      ) {
        setPagination({ scope, page: nextPage })
      }
    },
    isFetching: query.isFetching,
    isPending: query.isPending,
    isError: query.isError,
    isSuccess: query.isSuccess,
    error: query.error,
    refetch: query.refetch,
  }
}
