import { Eye, FileText, Image as ImageIcon } from "lucide-react";
import { formatBytes } from "../../../lib/format";
import type { TicketTaskAttachmentResponse } from "../../../types/api";

interface TaskEvidenceButtonsProps {
  attachments: TicketTaskAttachmentResponse[];
  onOpen: (attachment: TicketTaskAttachmentResponse) => void;
}

/** Un botón por archivo de la tarea, con su tamaño; las imágenes se distinguen por el icono. */
export function TaskEvidenceButtons({ attachments, onOpen }: TaskEvidenceButtonsProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {attachments.map((att) => (
        <button
          key={att.id}
          type="button"
          onClick={() => onOpen(att)}
          title={`Abrir: ${att.fileName}`}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11.5px] font-medium text-zinc-800 transition-colors hover:border-zinc-300 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-brand-red/25"
        >
          {att.contentType.startsWith("image/") ? (
            <ImageIcon className="size-3 text-brand-red" />
          ) : (
            <FileText className="size-3 text-zinc-500" />
          )}
          <span className="truncate max-w-[150px]">{att.fileName}</span>
          <span className="text-[10px] text-zinc-400 tabular-nums">({formatBytes(att.sizeBytes)})</span>
          <Eye className="size-3 text-zinc-400 ml-0.5" />
        </button>
      ))}
    </div>
  );
}
