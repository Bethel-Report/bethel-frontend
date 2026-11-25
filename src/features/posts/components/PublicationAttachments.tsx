import { useState } from "react"
import { Download, Paperclip, Trash } from "lucide-react"
import { toast } from "sonner"
import { ApiError } from "@/shared/api/client"
import { Button } from "@/shared/components/button"
import { ConfirmationDialog } from "@/shared/components/ui/ConfirmationDialog"
import { FileDropzone } from "@/shared/components/ui/FileDropzone"
import { Pagination } from "@/shared/components/ui/Pagination"
import {
  downloadAttachment,
  type PublicationAttachment,
} from "../api/publications"
import {
  useAttachments,
  useDeleteAttachment,
  useUploadAttachment,
} from "../api/queries"
import { PublicationQueryState } from "./PublicationQueryState"

type AttachmentScope = {
  id: number
  management: boolean
  canManage: boolean
}

export function PublicationAttachments({
  id,
  management,
  canManage,
}: AttachmentScope) {
  const query = useAttachments(id, management)
  const upload = useUploadAttachment(id)
  const [files, setFiles] = useState<File[]>([])

  function submitFile() {
    if (!files[0]) return
    upload.mutate(files[0], {
      onSuccess: () => {
        setFiles([])
        toast.success("Anexo enviado.")
      },
    })
  }

  return (
    <div className="space-y-4">
      {query.isPending || query.isError ? (
        <PublicationQueryState
          title="Não foi possível carregar os anexos"
          {...query}
        />
      ) : query.items.length === 0 ? (
        <p className="text-muted-foreground">
          Esta postagem ainda não tem anexos.
        </p>
      ) : (
        <>
          <ul className="divide-y rounded-md border">
            {query.items.map((attachment) => (
              <AttachmentRow
                key={attachment.id}
                id={id}
                attachment={attachment}
                management={management}
                canManage={canManage}
              />
            ))}
          </ul>
          {query.totalPages > 1 && (
            <Pagination ariaLabel="Paginação de anexos" {...query} />
          )}
        </>
      )}
      {canManage && (
        <div className="space-y-2">
          <FileDropzone
            files={files}
            onFilesChange={(nextFiles) => {
              upload.reset()
              setFiles(nextFiles)
            }}
            maxFiles={1}
            disabled={upload.isPending}
            aria-label="Selecionar anexo"
            hint="Selecione um arquivo por envio."
          />
          {upload.isError && (
            <p role="alert" className="text-destructive">
              {upload.error instanceof ApiError
                ? upload.error.message
                : "Não foi possível enviar o anexo."}
            </p>
          )}
          <Button
            type="button"
            onClick={submitFile}
            disabled={!files.length || upload.isPending}
          >
            {upload.isPending ? "Enviando…" : "Enviar anexo"}
          </Button>
        </div>
      )}
    </div>
  )
}

function AttachmentRow({
  id,
  attachment,
  management,
  canManage,
}: AttachmentScope & { attachment: PublicationAttachment }) {
  const [downloading, setDownloading] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const remove = useDeleteAttachment(id)

  async function download() {
    setDownloading(true)
    try {
      const file = await downloadAttachment(id, attachment.id, management)
      const url = URL.createObjectURL(file)
      const link = document.createElement("a")
      link.href = url
      link.download = attachment.filename
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Não foi possível baixar o anexo.",
      )
    } finally {
      setDownloading(false)
    }
  }

  return (
    <li className="flex items-center gap-2 p-2 sm:px-3">
      <Paperclip aria-hidden="true" className="size-4 shrink-0 text-primary" />
      <span className="min-w-0 flex-1 break-words text-sm">
        {attachment.filename}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => void download()}
        disabled={downloading}
        aria-label={`Baixar ${attachment.filename}`}
      >
        <Download aria-hidden="true" />
      </Button>
      {canManage && (
        <ConfirmationDialog
          trigger={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Excluir ${attachment.filename}`}
            >
              <Trash aria-hidden="true" />
            </Button>
          }
          open={confirmOpen}
          onOpenChange={(open) => {
            remove.reset()
            setConfirmOpen(open)
          }}
          title="Excluir anexo?"
          description={`O arquivo ${attachment.filename} será removido da postagem.`}
          confirmLabel="Excluir anexo"
          onConfirm={() =>
            remove.mutate(attachment.id, {
              onSuccess: () => setConfirmOpen(false),
            })
          }
          isPending={remove.isPending}
          error={
            remove.isError
              ? remove.error instanceof ApiError
                ? remove.error.message
                : "Não foi possível excluir o anexo."
              : undefined
          }
        />
      )}
    </li>
  )
}
