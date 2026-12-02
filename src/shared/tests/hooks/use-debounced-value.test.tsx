import { act, fireEvent, render, screen } from "@testing-library/react"
import { useEffect, useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { useDebouncedValue } from "../../hooks/use-debounced-value"

describe("useDebouncedValue", () => {
  it("faz uma busca por sequência de digitação após a pausa", () => {
    vi.useFakeTimers()
    const search = vi.fn<(value: string) => void>()

    function Search() {
      const [value, setValue] = useState("")
      const term = useDebouncedValue(value)

      useEffect(() => {
        if (term) search(term)
      }, [term])

      return (
        <input
          aria-label="Busca"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      )
    }

    try {
      render(<Search />)
      const input = screen.getByRole("textbox", { name: "Busca" })

      fireEvent.change(input, { target: { value: "b" } })
      act(() => vi.advanceTimersByTime(100))
      fireEvent.change(input, { target: { value: "be" } })
      act(() => vi.advanceTimersByTime(200))
      expect(search).not.toHaveBeenCalled()

      act(() => vi.advanceTimersByTime(100))
      expect(search).toHaveBeenCalledTimes(1)
      expect(search).toHaveBeenLastCalledWith("be")

      fireEvent.change(input, { target: { value: "bet" } })
      act(() => vi.advanceTimersByTime(300))
      expect(search).toHaveBeenCalledTimes(2)
      expect(search).toHaveBeenLastCalledWith("bet")
    } finally {
      vi.useRealTimers()
    }
  })
})
