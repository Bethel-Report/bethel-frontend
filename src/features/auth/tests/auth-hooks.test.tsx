import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import type { PropsWithChildren } from "react"
import { MemoryRouter } from "react-router"
import { describe, expect, it, vi } from "vitest"
import { apiRequest } from "@/shared/api/client"
import { AuthContext } from "../contexts/AuthContext"
import { initializeSession, logoutSession } from "../session"
import type { Admission, AuthContextValue, Profile } from "../types"
import { useAdmissionForm } from "../hooks/useAdmissionForm"
import { useAuth } from "../hooks/useAuth"
import { useAuthRouting } from "../hooks/useAuthRouting"
import { useAuthSession } from "../hooks/useAuthSession"

vi.mock("@/shared/api/client", () => ({ apiRequest: vi.fn() }))
vi.mock("../session", () => ({
  initializeSession: vi.fn(),
  logoutSession: vi.fn(),
  keycloak: {
    clearToken: vi.fn(),
    updateToken: vi.fn(),
  },
}))

const admission: Admission = {
  name: "Maria de Souza",
  birthday: "2000-01-01",
  city: "Fortaleza",
  address: "Rua das Flores, 10",
  volunteer: false,
  masonicRelationship: false,
  member: true,
  sponsorship: false,
}

const profile: Profile = {
  ...admission,
  id: 1,
  email: "maria@example.test",
  active: true,
  permission: { role: "GRANDE_CONSELHO", bethelId: null, bethelName: null },
}

function authWrapper(status: AuthContextValue["status"]) {
  const auth: AuthContextValue = {
    status,
    profile: status === "authenticated" ? profile : null,
    updateProfile: vi.fn(),
    reload: vi.fn(),
    logout: vi.fn(),
  }

  function Wrapper({ children }: PropsWithChildren) {
    return (
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={["/formularios"]}>
          {children}
        </MemoryRouter>
      </AuthContext.Provider>
    )
  }

  return { auth, wrapper: Wrapper }
}

describe("useAuth", () => {
  it("disponibiliza o valor do contexto", () => {
    const { auth, wrapper } = authWrapper("authenticated")
    const { result } = renderHook(() => useAuth(), { wrapper })
    expect(result.current).toBe(auth)
  })
})

describe("useAuthRouting", () => {
  it.each([
    ["initializing", true, null],
    ["guest", false, "/login"],
    ["admission", false, "/admission/complete"],
    ["authenticated", false, null],
  ] as const)("calcula o destino para %s", (status, isLoading, redirectTo) => {
    const { wrapper } = authWrapper(status)
    const { result } = renderHook(() => useAuthRouting(), { wrapper })
    expect(result.current).toEqual({ isLoading, redirectTo })
  })
})

describe("useAuthSession", () => {
  it("carrega o perfil e limpa a sessão ao sair", async () => {
    vi.mocked(initializeSession).mockResolvedValueOnce(true)
    vi.mocked(apiRequest).mockResolvedValueOnce(profile)
    vi.mocked(logoutSession).mockResolvedValueOnce(undefined)
    const client = new QueryClient()

    function Wrapper({ children }: PropsWithChildren) {
      return (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      )
    }

    const { result } = renderHook(() => useAuthSession(), { wrapper: Wrapper })

    await waitFor(() => expect(result.current.status).toBe("authenticated"))
    expect(result.current.profile).toEqual(profile)
    expect(apiRequest).toHaveBeenCalledWith("/api/users/me")

    await act(() => result.current.logout())
    expect(logoutSession).toHaveBeenCalledOnce()
    expect(result.current.status).toBe("guest")
    expect(result.current.profile).toBeNull()
  })
})

describe("useAdmissionForm", () => {
  it("envia o cadastro e atualiza o perfil", async () => {
    vi.mocked(apiRequest)
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(profile)
    const { auth, wrapper } = authWrapper("admission")
    const { result } = renderHook(() => useAdmissionForm(), { wrapper })

    expect(result.current.status).toBe("editing")
    await act(() => result.current.submit(admission))

    expect(apiRequest).toHaveBeenNthCalledWith(1, "/api/admission/complete", {
      method: "POST",
      body: JSON.stringify(admission),
    })
    expect(apiRequest).toHaveBeenNthCalledWith(2, "/api/users/me")
    expect(auth.updateProfile).toHaveBeenCalledWith(profile)
  })
})
