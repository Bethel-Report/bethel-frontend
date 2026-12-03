import { useAuth } from "@/features/auth/hooks/useAuth"
import { FormsPage } from "./FormsPage"

export function FormsIndexPage() {
  const { profile } = useAuth()
  const publishedOnly = profile?.permission?.role === "CONSELHO_DE_BETHEL"
  return <FormsPage key={String(publishedOnly)} publishedOnly={publishedOnly} />
}
