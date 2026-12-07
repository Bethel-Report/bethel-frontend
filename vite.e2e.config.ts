import { loadEnv, mergeConfig, defineConfig } from "vite"
import baseConfig from "./vite.config.ts"

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const service = {
    host: "127.0.0.1",
    port: Number(env.E2E_FRONTEND_PORT || 3300),
    strictPort: true,
    proxy: {
      "/api": {
        target: env.E2E_BACKEND_URL || "http://localhost:18080",
        changeOrigin: true,
      },
    },
  }
  return mergeConfig(baseConfig, {
    build: { outDir: ".e2e-dist", chunkSizeWarningLimit: 1000 },
    preview: service,
    server: service,
  })
})
