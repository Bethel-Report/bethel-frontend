import { loadEnv, mergeConfig, defineConfig } from "vite"
import baseConfig from "./vite.config.ts"

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  return mergeConfig(baseConfig, {
    server: {
      host: "127.0.0.1",
      port: Number(env.E2E_FRONTEND_PORT || 3000),
      strictPort: true,
      proxy: {
        "/api": {
          target: env.E2E_BACKEND_URL || "http://localhost:18080",
          changeOrigin: true,
        },
      },
    },
  })
})
