import { apiRequest } from "@/shared/api/client"
import { bethelsPath } from "./bethels"

export type ReportGenerationInput = {
  type: "FINANCEIRO" | "MEMBROS" | "FORMULARIOS"
  format: "PDF" | "XLSX"
  periodStart: string
  periodEnd: string
}

export function requestReportGeneration(
  bethelId: number,
  input: ReportGenerationInput,
) {
  return apiRequest<unknown>(`${bethelsPath}/${bethelId}/report-generations`, {
    method: "POST",
    body: JSON.stringify(input),
  })
}
