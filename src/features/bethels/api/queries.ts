import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { ApiError } from "@/shared/api/client"
import { usePaginatedList } from "@/shared/hooks/use-paginated-list"
import {
  bethelsPath,
  createBethel,
  getBethel,
  setBethelActive,
  updateBethel,
  type Bethel,
  type BethelFilters,
  type BethelInput,
} from "./bethels"

const bethelKeys = {
  lists: [bethelsPath] as const,
  detail: (id: number) => ["bethels", "detail", id] as const,
}

export function useBethels(filters: BethelFilters, pageSize: number) {
  return usePaginatedList<Bethel>(bethelsPath, { filters, pageSize })
}

function bethelQuery(id: number) {
  return {
    queryKey: bethelKeys.detail(id),
    queryFn: ({ signal }: { signal: AbortSignal }) => getBethel(id, signal),
    enabled: Number.isSafeInteger(id) && id > 0,
    retry: (count: number, error: Error) =>
      count < 1 && !(error instanceof ApiError && error.status < 500),
  }
}

export function useBethel(id: number) {
  return useQuery(bethelQuery(id))
}

export function useBethelDetails(ids: number[]) {
  const uniqueIds = [...new Set(ids)]
  const results = useQueries({ queries: uniqueIds.map(bethelQuery) })
  return new Map(results.flatMap(({ data }) => (data ? [[data.id, data]] : [])))
}

export function useBethelNames(ids: number[]) {
  return new Map(
    [...useBethelDetails(ids)].map(([id, bethel]) => [id, bethel.name]),
  )
}

export function useSaveBethel(id?: number) {
  const syncBethel = useSyncBethel()

  return useMutation({
    mutationFn: (input: BethelInput) =>
      id === undefined ? createBethel(input) : updateBethel(id, input),
    onSuccess: syncBethel,
  })
}

export function useSetBethelActive(id: number) {
  const syncBethel = useSyncBethel()

  return useMutation({
    mutationFn: (active: boolean) => setBethelActive(id, active),
    onSuccess: syncBethel,
  })
}

function useSyncBethel() {
  const queryClient = useQueryClient()

  return async (bethel: Bethel) => {
    const detailKey = bethelKeys.detail(bethel.id)
    await queryClient.cancelQueries({ queryKey: detailKey })
    queryClient.setQueryData(detailKey, bethel)
    await queryClient.invalidateQueries({ queryKey: bethelKeys.lists })
  }
}
