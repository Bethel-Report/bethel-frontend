import { fileURLToPath, URL } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

const telemetryProxy = {
  "^/telemetry/v1/(traces|logs)$": {
    target: "http://localhost:4318",
    rewrite: (path: string) => path.replace(/^\/telemetry/, ""),
  },
}

export default defineConfig({
  server: {
    host: "::",
    port: 3000,
    proxy: {
      "/api": { target: "http://localhost:8080", changeOrigin: true },
      ...telemetryProxy,
    },
  },
  preview: {
    host: "::",
    port: 3000,
    proxy: telemetryProxy,
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
})
