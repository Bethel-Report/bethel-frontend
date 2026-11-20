import { useParams } from "react-router"
import { useBethel } from "../api/queries"
import { BethelForm } from "../components/BethelForm"
import { BethelQueryState } from "../components/BethelQueryState"
import { Skeleton } from "@/shared/components/skeleton"

export function EditBethelPage() {
  const { id } = useParams()
  const bethelId = Number(id)
  const query = useBethel(bethelId)

  if (!query.data) {
    return (
      <BethelQueryState
        id={bethelId}
        isPending={query.isPending}
        loadingFallback={<Skeleton className="w-full h-[540px]" />}
        isFetching={query.isFetching}
        error={query.error}
        retry={() => void query.refetch()}
      />
    )
  }

  return <BethelForm key={query.data.id} bethel={query.data} />
}
