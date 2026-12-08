import { apiDownload, apiRequest } from "@/shared/api/client"

export const publicationTypes = [
  "ACTIVITY",
  "GUIDANCE",
  "ANNOUNCEMENT",
] as const
export const publicationAudiences = ["ALL_BETHELS", "BETHELS", "USERS"] as const

export type PublicationType = (typeof publicationTypes)[number]
export type PublicationAudience = (typeof publicationAudiences)[number]

export type PublicationInput = {
  title: string
  content: string
  type: PublicationType
  activityDate: string | null
  bethelId: number | null
  audience: PublicationAudience
  displayFrom: string | null
  displayUntil: string | null
  targetBethelIds: number[]
  targetUserIds: number[]
}

export type Publication = Omit<
  PublicationInput,
  "targetBethelIds" | "targetUserIds"
> & {
  id: number
  authorId: number
  createdAt: string
  updatedAt: string
}

export type PublicationTarget = { id: number; name: string }

export type PublicationDetail = Publication & {
  targetBethelIds?: PublicationTarget[]
  targetUserIds?: PublicationTarget[]
}

export type PublicationFilters = {
  title?: string
  type?: PublicationType
  bethelId?: number
  order?: "ASC" | "DESC"
  management?: boolean
}

export type PublicationAttachment = {
  id: number
  filename: string
  contentType: string
  size: number
  createdAt: string
}

export const publicationsPath = "/api/publications"
export const publicationPath = (id: number) => `${publicationsPath}/${id}`
export const attachmentsPath = (id: number) =>
  `${publicationPath(id)}/attachments`

export function getPublication(
  id: number,
  management: boolean,
  signal?: AbortSignal,
) {
  return apiRequest<PublicationDetail>(
    publicationPath(id) + (management ? "?management=true" : ""),
    { signal },
  )
}

export function savePublication(input: PublicationInput, id?: number) {
  return apiRequest<Publication>(
    id === undefined ? publicationsPath : publicationPath(id),
    {
      method: id === undefined ? "POST" : "PUT",
      body: JSON.stringify(input),
    },
  )
}

export function deletePublication(id: number) {
  return apiRequest<void>(publicationPath(id), { method: "DELETE" })
}

export function uploadAttachment(id: number, file: File) {
  const body = new FormData()
  body.append("file", file)
  return apiRequest<PublicationAttachment>(attachmentsPath(id), {
    method: "POST",
    body,
  })
}

export function downloadAttachment(
  id: number,
  attachmentId: number,
  management: boolean,
) {
  return apiDownload(
    `${attachmentsPath(id)}/${attachmentId}` +
      (management ? "?management=true" : ""),
  )
}

export function deleteAttachment(id: number, attachmentId: number) {
  return apiRequest<void>(`${attachmentsPath(id)}/${attachmentId}`, {
    method: "DELETE",
  })
}
