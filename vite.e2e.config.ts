import {
  loadEnv,
  mergeConfig,
  defineConfig,
  type PreviewServer,
  type ViteDevServer,
} from "vite"
import baseConfig from "./vite.config.ts"

function receiveTelemetry(server: PreviewServer | ViteDevServer) {
  server.middlewares.use("/telemetry/v1", (request, response, next) => {
    if (
      request.method !== "POST" ||
      !/^\/(traces|logs)(?:\?|$)/.test(request.url ?? "")
    ) {
      next()
      return
    }
    request.resume()
    response.statusCode = 204
    response.end()
  })
}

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
    plugins: [
      {
        name: "e2e-local-telemetry",
        configureServer: receiveTelemetry,
        configurePreviewServer: receiveTelemetry,
      },
    ],
    build: { outDir: ".e2e-dist", chunkSizeWarningLimit: 1000 },
    preview: service,
    server: service,
  })
})
