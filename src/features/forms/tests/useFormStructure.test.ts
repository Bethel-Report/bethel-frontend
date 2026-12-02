import { act, renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { useFormStructure } from "../hooks/useFormStructure"

const first = {
  id: "first",
  name: "Dados pessoais",
  description: "",
  fields: [],
}
const second = { id: "second", name: "Endereço", description: "", fields: [] }

describe("useFormStructure", () => {
  it("adiciona uma seção vazia", () => {
    const { result } = renderHook(() => useFormStructure([first]))

    act(() => result.current.addSection())

    expect(result.current.sections).toEqual([
      first,
      { id: expect.any(String), name: "", description: "", fields: [] },
    ])
  })

  it("edita uma seção", () => {
    const { result } = renderHook(() => useFormStructure([first, second]))

    act(() =>
      result.current.updateSection(second.id, { name: "Identificação" }),
    )

    expect(result.current.sections).toEqual([
      first,
      { ...second, name: "Identificação" },
    ])
  })

  it("reordena as seções", () => {
    const { result } = renderHook(() => useFormStructure([first, second]))

    act(() => result.current.moveSection(second.id, -1))

    expect(result.current.sections).toEqual([second, first])
  })

  it("remove uma seção", () => {
    const { result } = renderHook(() => useFormStructure([first, second]))

    act(() => result.current.removeSection(first.id))

    expect(result.current.sections).toEqual([second])
  })

  it("edita um campo de seleção e suas opções", () => {
    const { result } = renderHook(() => useFormStructure())
    const [{ id: sectionId }] = result.current.sections

    act(() => result.current.addField(sectionId, "select"))
    const [field] = result.current.sections[0].fields
    const [firstOption] = field.options

    act(() => {
      result.current.updateField(sectionId, field.id, {
        name: "Cidade",
        required: true,
      })
      result.current.updateOption(
        sectionId,
        field.id,
        firstOption.id,
        "Fortaleza",
      )
      result.current.addOption(sectionId, field.id)
    })

    const [updated] = result.current.sections[0].fields
    expect(updated).toMatchObject({
      name: "Cidade",
      required: true,
      type: "select",
    })
    expect(updated.options.map((option) => option.value)).toEqual([
      "Fortaleza",
      "",
    ])
  })
})
