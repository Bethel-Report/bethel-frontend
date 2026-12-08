import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import type { PropsWithChildren } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { apiRequest } from "@/shared/api/client"
import {
  usePaginatedList,
  type PageResponse,
} from "../../hooks/use-paginated-list"

vi.mock("@/shared/api/client", () => ({ apiRequest: vi.fn() }))

const items = [
  { id: 1, active: true },
  { id: 2, active: false },
  { id: 3, active: true },
]

describe("usePaginatedList", () => {
  beforeEach(() => {
    vi.mocked(apiRequest).mockImplementation(async (endpoint) => {
      const params = new URL(endpoint, "https://example.test").searchParams
      const page = Number(params.get("page"))
      const size = Number(params.get("size"))
      const active = params.get("active")
      const filtered = items.filter(
        (item) => active === null || String(item.active) === active,
      )
      const response: PageResponse<(typeof items)[number]> = {
        content: filtered.slice(page * size, (page + 1) * size),
        number: page,
        size,
        totalElements: filtered.length,
        totalPages: Math.ceil(filtered.length / size),
      }
      return response
    })
  })

  function renderList() {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    function Wrapper({ children }: PropsWithChildren) {
      return (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      )
    }

    return renderHook(
      ({ active }: { active?: boolean }) =>
        usePaginatedList<(typeof items)[number]>("/api/items", {
          filters: { active },
          pageSize: 2,
        }),
      { wrapper: Wrapper, initialProps: {} },
    )
  }

  it("devolve os itens da página atual ao avançar e voltar", async () => {
    const { result } = renderList()

    await waitFor(() => expect(result.current.items).toEqual(items.slice(0, 2)))
    expect(result.current.currentPage).toBe(1)

    act(() => result.current.setPage(2))
    await waitFor(() => expect(result.current.items).toEqual(items.slice(2)))
    expect(result.current.currentPage).toBe(2)

    act(() => result.current.setPage(1))
    await waitFor(() => expect(result.current.items).toEqual(items.slice(0, 2)))
    expect(result.current.currentPage).toBe(1)
  })

  it("aplica os filtros e volta à primeira página", async () => {
    const { result, rerender } = renderList()
    await waitFor(() => expect(result.current.totalPages).toBe(2))
    act(() => result.current.setPage(2))
    await waitFor(() => expect(result.current.items).toEqual(items.slice(2)))

    rerender({ active: true })

    await waitFor(() =>
      expect(result.current.items).toEqual([items[0], items[2]]),
    )
    expect(result.current.currentPage).toBe(1)
    expect(result.current.totalPages).toBe(1)
  })
})
