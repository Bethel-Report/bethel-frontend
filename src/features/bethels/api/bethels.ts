import { apiRequest } from "@/shared/api/client"

export type BethelInput = {
  number: number
  name: string
  foundationDate: string
  city: string
  address: string
  email: string
  sponsoringLodge: string
}

export type Bethel = Omit<BethelInput, "foundationDate"> & {
  id: number
  active: boolean
  foundationDate: string | null
}

export type BethelFilters = {
  name?: string
  active?: boolean
}

export const bethelsPath = "/api/bethels"

export function getBethel(id: number, signal?: AbortSignal) {
  return apiRequest<Bethel>(`${bethelsPath}/${id}`, { signal })
}

export function createBethel(input: BethelInput) {
  return apiRequest<Bethel>(bethelsPath, {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateBethel(id: number, input: BethelInput) {
  return apiRequest<Bethel>(`${bethelsPath}/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
}

export function setBethelActive(id: number, active: boolean) {
  const action = active ? "activate" : "deactivate"
  return apiRequest<Bethel>(`${bethelsPath}/${id}/${action}`, {
    method: "PATCH",
  })
}
