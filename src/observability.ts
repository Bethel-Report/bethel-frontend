import { onCLS, onINP, onLCP, type Metric } from "web-vitals"

const resource = {
  attributes: [
    { key: "service.name", value: { stringValue: "bethel-frontend" } },
  ],
}
const scope = { name: "bethel-frontend.browser" }

function randomId(length: number) {
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")
}

function timestamp(relativeTime: number) {
  return (
    BigInt(Math.round((performance.timeOrigin + relativeTime) * 1_000)) * 1_000n
  ).toString()
}

function exportTelemetry(signal: "traces" | "logs", payload: object) {
  void fetch(`/telemetry/v1/${signal}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    credentials: "omit",
    keepalive: true,
  }).catch(() => {
    // Telemetry delivery must not interrupt the application.
  })
}

type SpanContext = { traceId: string; spanId: string }

let pageContext: SpanContext | undefined

export function activePageContext() {
  return pageContext
}

function exportSpan(span: object) {
  exportTelemetry("traces", {
    resourceSpans: [
      {
        resource,
        scopeSpans: [
          {
            scope,
            spans: [span],
          },
        ],
      },
    ],
  })
}

function recordSpan(name: string, start: number, end: number, route?: string) {
  const context = { traceId: randomId(16), spanId: randomId(8) }
  exportSpan({
    ...context,
    name,
    kind: 1,
    attributes: route
      ? [{ key: "page.route", value: { stringValue: route } }]
      : [],
    startTimeUnixNano: timestamp(start),
    endTimeUnixNano: timestamp(end),
    status: { code: name === "browser.error" ? 2 : 0 },
  })
  return context
}

export async function fetchApiWithTrace(
  url: URL,
  options: RequestInit,
  parent: SpanContext | undefined,
) {
  const traceId = parent?.traceId ?? randomId(16)
  const spanId = randomId(8)
  const method = (options.method ?? "GET").toUpperCase()
  const headers = new Headers(options.headers)
  headers.set("traceparent", `00-${traceId}-${spanId}-01`)

  const start = performance.now()
  let response: Response | undefined
  try {
    response = await fetch(url, { ...options, headers })
    return response
  } finally {
    const attributes = [
      { key: "http.request.method", value: { stringValue: method } },
    ]
    exportSpan({
      traceId,
      spanId,
      parentSpanId: parent?.spanId,
      name: method,
      kind: 3,
      attributes: response
        ? [
            ...attributes,
            {
              key: "http.response.status_code",
              value: { intValue: response.status },
            },
          ]
        : attributes,
      startTimeUnixNano: timestamp(start),
      endTimeUnixNano: timestamp(performance.now()),
      status: { code: response?.ok ? 0 : 2 },
    })
  }
}

export function recordPageView(route: string) {
  const now = performance.now()
  const context = recordSpan(`page.view ${route}`, now, now, route)
  pageContext = context
  recordLog({
    ...context,
    timeUnixNano: timestamp(now),
    severityNumber: 9,
    severityText: "INFO",
    body: {
      stringValue: JSON.stringify({ event: "page_view", page_route: route }),
    },
  })
}

function recordPageLoad() {
  const [navigation] = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[]
  if (navigation?.loadEventEnd > 0) {
    recordSpan("page.load", navigation.startTime, navigation.loadEventEnd)
  }
}

let lastErrorAt = -Infinity
function recordError(kind: "uncaught_exception" | "unhandled_rejection") {
  const now = performance.now()
  if (now - lastErrorAt < 1_000) return
  lastErrorAt = now

  const context = recordSpan("browser.error", now, now)
  recordLog({
    ...context,
    timeUnixNano: timestamp(now),
    severityNumber: 17,
    severityText: "ERROR",
    body: { stringValue: kind },
  })
}

function recordLog(record: object) {
  exportTelemetry("logs", {
    resourceLogs: [{ resource, scopeLogs: [{ scope, logRecords: [record] }] }],
  })
}

function recordWebVital({ name, value }: Metric) {
  recordLog({
    timeUnixNano: timestamp(performance.now()),
    severityNumber: 9,
    severityText: "INFO",
    body: {
      stringValue: JSON.stringify({
        event: "web_vital",
        metric_name: name,
        metric_value: value,
      }),
    },
  })
}

onLCP(recordWebVital)
onINP(recordWebVital)
onCLS(recordWebVital)

window.addEventListener("error", () => recordError("uncaught_exception"))
window.addEventListener("unhandledrejection", () =>
  recordError("unhandled_rejection"),
)
if (document.readyState === "complete") {
  setTimeout(recordPageLoad, 0)
} else {
  window.addEventListener("load", () => setTimeout(recordPageLoad, 0), {
    once: true,
  })
}
