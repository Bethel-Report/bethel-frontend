import { randomBytes } from "node:crypto"
import { execFileSync } from "node:child_process"
import {
  readFileSync,
  writeFileSync,
  appendFileSync,
  mkdirSync,
  existsSync,
} from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const command = process.argv[2]
const dependencies = JSON.parse(
  readFileSync(resolve(root, "e2e/dependencies.json"), "utf8"),
)
const artifacts = resolve(root, "e2e/ci-artifacts")
const composeArgs = [
  "compose",
  "--env-file",
  "e2e/.env.e2e",
  "-f",
  "e2e/docker-compose.yml",
  "-f",
  "e2e/docker-compose.ci.yml",
]
const run = (bin, args) =>
  execFileSync(bin, args, {
    cwd: root,
    encoding: "utf8",
    timeout: 30_000,
    stdio: ["ignore", "pipe", "pipe"],
  }).trim()
const compose = (...args) => run("docker", [...composeArgs, ...args])
const parseEnv = (path) =>
  Object.fromEntries(
    readFileSync(path, "utf8")
      .split("\n")
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const i = line.indexOf("=")
        return [line.slice(0, i), line.slice(i + 1)]
      }),
  )
const guard = () => {
  if (
    process.env.GITHUB_ACTIONS !== "true" ||
    process.env.RUNNER_ENVIRONMENT !== "github-hosted" ||
    root !== resolve(process.env.GITHUB_WORKSPACE || "/", "bethel-frontend")
  ) {
    throw new Error(
      "Esta operação exige um runner efêmero hospedado pelo GitHub e checkout em bethel-frontend.",
    )
  }
}
const redact = (value) => {
  let result = String(value)
  if (existsSync(resolve(root, "e2e/.env.e2e"))) {
    for (const [key, secret] of Object.entries(
      parseEnv(resolve(root, "e2e/.env.e2e")),
    )) {
      if (/PASSWORD|SECRET/.test(key) && secret)
        result = result.split(secret).join("[REDACTED]")
    }
  }
  return result.replace(/Bearer\s+[A-Za-z0-9._~-]+/gi, "Bearer [REDACTED]")
}
const status = async (url, expected) => {
  try {
    return (
      (await fetch(url, { signal: AbortSignal.timeout(5000) })).status ===
      expected
    )
  } catch {
    return false
  }
}

try {
  if (command === "resolve") {
    for (const [name, value] of Object.entries(dependencies)) {
      if (
        !["backend", "worker", "broker"].includes(name) ||
        !/^Bethel-Report\/bethel-[a-z-]+$/.test(value.repository) ||
        !/^[a-f0-9]{40}$/.test(value.ref)
      )
        throw new Error("Manifesto de dependências inválido")
      const output = `${name}_repository=${value.repository}\n${name}_ref=${value.ref}\n`
      if (process.env.GITHUB_OUTPUT)
        appendFileSync(process.env.GITHUB_OUTPUT, output)
      else process.stdout.write(output)
    }
    for (const name of ["backend", "worker", "broker"])
      if (!dependencies[name]) throw new Error(`Dependência ausente: ${name}`)
  } else {
    guard()
    if (command === "prepare") {
      const envFiles = [
        resolve(root, ".env.e2e"),
        resolve(root, "e2e/.env.e2e"),
      ]
      if (envFiles.some(existsSync))
        throw new Error(
          "Recusando sobrescrever arquivos de ambiente existentes",
        )
      const versions = {
        frontend: run("git", ["rev-parse", "HEAD"]),
        dependencies: {},
      }
      for (const [name, value] of Object.entries(dependencies)) {
        const actual = run("git", [
          "-C",
          resolve(root, "..", value.repository.split("/")[1]),
          "rev-parse",
          "HEAD",
        ])
        if (actual !== value.ref)
          throw new Error(`Checkout inesperado: ${name}`)
        versions.dependencies[name] = { ...value, actual }
      }
      const env = parseEnv(resolve(root, "e2e/.env.e2e.example"))
      for (const key of Object.keys(env)) {
        if (/PASSWORD|SECRET/.test(key)) {
          env[key] = randomBytes(24).toString("hex")
          console.log(`::add-mask::${env[key]}`)
        }
      }
      env.E2E_BOOTSTRAP_ADMIN_ENABLED = "true"
      env.E2E_BOOTSTRAP_ADMIN_EMAIL = "admin@bethelreport.local"
      writeFileSync(
        envFiles[0],
        readFileSync(resolve(root, ".env.e2e.example")),
        { flag: "wx", mode: 0o600 },
      )
      writeFileSync(
        envFiles[1],
        Object.entries(env)
          .map(([key, value]) => `${key}=${value}`)
          .join("\n") + "\n",
        { flag: "wx", mode: 0o600 },
      )
      mkdirSync(artifacts, { recursive: true })
      writeFileSync(
        resolve(artifacts, "versions.json"),
        JSON.stringify(versions, null, 2) + "\n",
      )
    } else if (command === "wait") {
      const deadline = Date.now() + 300_000
      let pending = []
      while (Date.now() < deadline) {
        pending = []
        for (const service of [
          "postgres",
          "rabbitmq",
          "minio",
          "keycloak",
          "backend",
          "worker",
          "mailpit",
          "keycloak-init",
        ]) {
          const id = compose("ps", "-aq", service)
          if (!id) {
            pending.push(service)
            continue
          }
          const state = JSON.parse(
            run("docker", ["inspect", "--format", "{{json .State}}", id]),
          )
          if (service === "keycloak-init") {
            if (state.Status === "exited" && state.ExitCode !== 0)
              throw new Error("Bootstrap do Keycloak falhou")
            if (state.Status !== "exited") pending.push(service)
          } else {
            if (["exited", "dead"].includes(state.Status))
              throw new Error(`Serviço encerrado: ${service}`)
            if (
              state.Status !== "running" ||
              (state.Health && state.Health.Status !== "healthy")
            )
              pending.push(service)
          }
        }
        for (const [label, url, expected] of [
          [
            "keycloak-http",
            "http://localhost:18081/realms/bethel-report/.well-known/openid-configuration",
            200,
          ],
          ["backend-http", "http://localhost:18080/api/users/me", 401],
          ["worker-http", "http://localhost:18082/health", 204],
          ["mailpit-http", "http://localhost:18025/api/v1/messages", 200],
        ])
          if (!(await status(url, expected))) pending.push(label)
        try {
          const env = parseEnv(resolve(root, "e2e/.env.e2e"))
          const count = compose(
            "exec",
            "-T",
            "postgres",
            "psql",
            "-U",
            env.E2E_POSTGRES_USER,
            "-d",
            env.E2E_POSTGRES_DB,
            "-tAc",
            "SELECT count(*) FROM users u JOIN permissions p ON p.user_id=u.id WHERE u.email='admin@bethelreport.local' AND u.active AND p.active AND p.role='GRANDE_CONSELHO' AND u.keycloak_user_id IS NOT NULL",
          )
          if (Number(count) < 1) pending.push("admin-bootstrap")
        } catch {
          pending.push("admin-bootstrap")
        }
        if (!pending.length) {
          console.log("Stack E2E pronto")
          break
        }
        console.log(`Aguardando: ${pending.join(", ")}`)
        await new Promise((done) => setTimeout(done, 3000))
      }
      if (pending.length)
        throw new Error(`Timeout de prontidão: ${pending.join(", ")}`)
    } else if (command === "diagnostics") {
      mkdirSync(artifacts, { recursive: true })
      for (const [file, args] of [
        ["compose-status.json", ["ps", "-a", "--format", "json"]],
        ["services.log", ["logs", "--no-color", "--tail", "500"]],
      ]) {
        try {
          writeFileSync(resolve(artifacts, file), redact(compose(...args)))
        } catch (error) {
          writeFileSync(
            resolve(artifacts, file),
            redact(error.stdout || error.stderr || error.message),
          )
        }
      }
    } else if (command === "down") {
      execFileSync("docker", [...composeArgs, "down", "--timeout", "30"], {
        cwd: root,
        stdio: "inherit",
        timeout: 120_000,
      })
    } else throw new Error("Comando inválido")
  }
} catch (error) {
  console.error(redact(error.message))
  process.exitCode = 1
}
