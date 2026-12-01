import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { ApiError, apiRequest } from "@/shared/api/client"
import type { FormFieldDetails } from "./queries"

export type ReportAnswer = {
  id: number
  fieldId: number
  fieldLabel: string
  fieldType: FormFieldDetails["type"]
  value: string | null
}

export type FormReport = {
  id: number
  bethelName: string
  formId: number
  status: "DRAFT" | "SUBMITTED" | "REOPENED"
  submittedAt: string | null
  answers: ReportAnswer[]
}

const reportsPath = "/api/reports"

export function useFormReports(formId: number) {
  return useQuery({
    queryKey: [reportsPath, "grand-council"],
    queryFn: ({ signal }) => apiRequest<FormReport[]>(reportsPath, { signal }),
    select: (reports) =>
      reports.filter(
        (report) => report.formId === formId && report.status !== "DRAFT",
      ),
  })
}

export function useReportDetails(id: number | undefined) {
  return useQuery({
    queryKey: [reportsPath, "grand-council", "detail", id],
    queryFn: ({ signal }) =>
      apiRequest<FormReport & { formName: string }>(`${reportsPath}/${id}`, {
        signal,
      }),
    enabled: id !== undefined,
  })
}

type BethelScope = { userId: number; bethelId: number }
export type AnswerChange = Pick<ReportAnswer, "fieldId" | "value">

function bethelReportOptions({ userId, bethelId }: BethelScope) {
  return queryOptions({
    queryKey: [reportsPath, "bethel", userId, bethelId],
    queryFn: ({ signal }) => apiRequest<FormReport[]>(reportsPath, { signal }),
  })
}

export function useBethelReport(scope: BethelScope, formId: number) {
  return useQuery({
    ...bethelReportOptions(scope),
    select: (reports) =>
      reports.find((report) => report.formId === formId) ?? null,
  })
}

export function useSaveBethelReport(scope: BethelScope, formId: number) {
  const client = useQueryClient()
  const options = bethelReportOptions(scope)
  const key = options.queryKey

  async function cacheReport(report: FormReport) {
    await client.cancelQueries({ queryKey: key })
    client.setQueryData(key, (reports = []) => [
      report,
      ...reports.filter((item) => item.id !== report.id),
    ])
  }

  return useMutation({
    mutationFn: async ({
      answers,
      submit,
    }: {
      answers: AnswerChange[]
      submit: boolean
    }) => {
      let report = client
        .getQueryData(key)
        ?.find((item) => item.formId === formId)
      if (!report) {
        try {
          report = await apiRequest<FormReport>(reportsPath, {
            method: "POST",
            body: JSON.stringify({ formId }),
          })
          await cacheReport(report)
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 409)) throw error
          const reports = await client.fetchQuery({ ...options, staleTime: 0 })
          report = reports.find((item) => item.formId === formId)
          if (!report) throw error
        }
      }
      if (answers.length) {
        report = await apiRequest<FormReport>(
          `${reportsPath}/${report.id}/answers`,
          {
            method: "PUT",
            body: JSON.stringify({ answers }),
          },
        )
        await cacheReport(report)
      }
      if (submit) {
        report = await apiRequest<FormReport>(
          `${reportsPath}/${report.id}/submit`,
          { method: "PATCH" },
        )
        await cacheReport(report)
        void client.invalidateQueries({
          queryKey: [reportsPath, "grand-council"],
        })
      }
      return report
    },
  })
}
