import { act, renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { useIsMobile } from "../../hooks/use-mobile"

describe("useIsMobile", () => {
  it("acompanha as mudanças de largura da tela", () => {
    const media = Object.assign(new EventTarget(), { matches: false })
    const matchMedia = vi.fn(() => media)
    vi.stubGlobal("matchMedia", matchMedia)

    try {
      const { result, unmount } = renderHook(() => useIsMobile())
      expect(matchMedia).toHaveBeenCalledWith("(max-width: 767px)")
      expect(result.current).toBe(false)

      act(() => {
        media.matches = true
        media.dispatchEvent(new Event("change"))
      })
      expect(result.current).toBe(true)
      unmount()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
