import { useParams } from "react-router"
import { Back } from "@/shared/components/ui/Back"
import { EmptyState } from "@/shared/components/ui/EmptyState"
import { usePublication } from "../api/queries"
import { PublicationForm } from "../components/PublicationForm"
import { PublicationQueryState } from "../components/PublicationQueryState"

export function EditPostPage() {
  const id = Number(useParams().id)
  const query = usePublication(id, true)

  if (query.data && !query.isError) {
    return <PublicationForm key={id} publication={query.data} />
  }

  return (
    <section className="w-full max-w-[1280px]">
      <Back />
      {!Number.isSafeInteger(id) || id <= 0 ? (
        <EmptyState
          title="Postagem não encontrada"
          description="Confira o endereço da postagem."
        />
      ) : (
        <PublicationQueryState
          title="Não foi possível carregar a postagem para edição"
          {...query}
        />
      )}
    </section>
  )
}
