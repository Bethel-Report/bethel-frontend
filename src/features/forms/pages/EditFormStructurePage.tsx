import { Link, useParams } from "react-router"
import { Button } from "@/shared/components/button"
import { ErrorState } from "@/shared/components/ui/ErrorState"
import { useFormDetails } from "../api/queries"
import { FormEditor } from "../components/FormEditor"
import { parseFormId } from "../form-model"

export function EditFormStructurePage() {
  const id = parseFormId(useParams().id)
  const form = useFormDetails(id)

  if (id === undefined) {
    return (
      <ErrorState
        title="Formulário não encontrado"
        description="Verifique o endereço informado."
      />
    )
  }
  if (form.isPending) return <p role="status">Carregando formulário…</p>
  if (form.isError) {
    return (
      <ErrorState
        title="Erro ao carregar formulário"
        description={form.error.message}
        onRetry={() => void form.refetch()}
        isRetrying={form.isFetching}
      />
    )
  }
  if (form.data.status !== "DRAFT") {
    return (
      <div className="space-y-4">
        <ErrorState
          title="Formulário bloqueado para edição"
          description="Somente rascunhos podem ser editados."
        />
        <Button asChild variant="outline">
          <Link to={`/formularios/${id}`}>Voltar ao formulário</Link>
        </Button>
      </div>
    )
  }
  return <FormEditor key={id} form={form.data} />
}
