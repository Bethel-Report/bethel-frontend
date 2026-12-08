import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactElement } from "react"
import { MemoryRouter } from "react-router"
import { describe, expect, it, vi } from "vitest"
import { apiRequest } from "@/shared/api/client"
import { AuthContext } from "../contexts/AuthContext"
import { AdmissionPage } from "../pages/AdmissionPage"
import { AuthErrorPage } from "../pages/AuthErrorPage"
import { LoginPage } from "../pages/LoginPage"
import { login } from "../session"
import type { Admission, AuthStatus, Profile } from "../types"

vi.mock(import("@/shared/api/client"), async (importOriginal) => ({
  ...(await importOriginal()),
  apiRequest: vi.fn(),
}))
vi.mock("../session", () => ({
  login: vi.fn(),
  resetPassword: vi.fn(),
}))

function renderAuthPage(page: ReactElement, status: AuthStatus) {
  const auth = {
    status,
    profile: null,
    updateProfile: vi.fn(),
    reload: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn().mockResolvedValue(undefined),
  }

  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter>{page}</MemoryRouter>
    </AuthContext.Provider>,
  )
  return auth
}

describe("Página de login", () => {
  it("inicia o login pelo provedor de identidade", async () => {
    const user = userEvent.setup()
    vi.mocked(login).mockResolvedValueOnce(undefined)
    renderAuthPage(<LoginPage />, "guest")

    await user.click(screen.getByRole("button", { name: "Entrar" }))

    expect(login).toHaveBeenCalledOnce()
    expect(
      screen.getByRole("button", { name: "Redirecionando…" }),
    ).toBeDisabled()
  })
})

describe("Página de conclusão do cadastro", () => {
  it("envia os dados preenchidos e carrega o perfil cadastrado", async () => {
    const user = userEvent.setup()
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
      permission: {
        role: "MEMBRO_ATIVO",
        bethelId: 7,
        bethelName: "Bethel Aurora",
      },
    }
    vi.mocked(apiRequest)
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(profile)
    const auth = renderAuthPage(<AdmissionPage />, "admission")

    await user.type(
      screen.getByRole("textbox", { name: "Nome" }),
      admission.name,
    )
    fireEvent.change(screen.getByLabelText("Data de nascimento"), {
      target: { value: admission.birthday },
    })
    await user.type(
      screen.getByRole("textbox", { name: "Cidade" }),
      admission.city,
    )
    await user.type(
      screen.getByRole("textbox", { name: "Endereço" }),
      admission.address,
    )
    await user.click(screen.getByRole("checkbox", { name: "Membro" }))
    await user.click(screen.getByRole("button", { name: "Concluir cadastro" }))

    await waitFor(() =>
      expect(auth.updateProfile).toHaveBeenCalledWith(profile),
    )
    expect(apiRequest).toHaveBeenNthCalledWith(1, "/api/admission/complete", {
      method: "POST",
      body: JSON.stringify(admission),
    })
    expect(apiRequest).toHaveBeenNthCalledWith(2, "/api/users/me")
  })
})

describe("Página de erro de autenticação", () => {
  it("permite tentar novamente quando o serviço está indisponível", async () => {
    const user = userEvent.setup()
    const auth = renderAuthPage(<AuthErrorPage />, "unavailable")
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível conectar ao serviço.",
    )

    await user.click(screen.getByRole("button", { name: "Tentar novamente" }))

    expect(auth.reload).toHaveBeenCalledOnce()
  })

  it("permite sair para trocar de conta quando falta uma permissão ativa", async () => {
    const user = userEvent.setup()
    const auth = renderAuthPage(<AuthErrorPage />, "no-permission")
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Seu cadastro não tem permissão ativa.",
    )

    await user.click(
      screen.getByRole("button", { name: "Sair / trocar conta" }),
    )

    expect(auth.logout).toHaveBeenCalledOnce()
  })
})
