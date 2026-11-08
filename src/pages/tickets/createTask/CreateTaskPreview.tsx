import { FileText } from "lucide-react";
import { formatBytes } from "../../../lib/format";

interface CreateTaskPreviewProps {
  title: string;
  description: string;
  assigneeLabel: string;
  dueDate: string;
  files: File[];
}

/** Resumen de lo escrito en el primer paso, con el responsable y el plazo elegidos. */
export function CreateTaskPreview({ title, description, assigneeLabel, dueDate, files }: CreateTaskPreviewProps) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50/60 p-3 space-y-2">
      <p className="font-heading text-[10.5px] font-bold uppercase tracking-[0.06em] text-zinc-400">Vista previa</p>
      <p className="font-heading text-[13px] font-semibold text-zinc-900 leading-tight">{title}</p>
      {description.trim() && (
        <p className="text-[12px] leading-relaxed text-zinc-600 line-clamp-4 whitespace-pre-line">{description.trim()}</p>
      )}
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-zinc-600">
        <span>
          <span className="text-zinc-400">Asignada a:</span>{" "}
          <strong className="font-semibold text-zinc-800">{assigneeLabel}</strong>
        </span>
        {dueDate && (
          <span>
            <span className="text-zinc-400">Vence:</span>{" "}
            <strong className="font-semibold text-zinc-800 tabular-nums">{dueDate}</strong>
          </span>
        )}
      </div>
      {files.length > 0 && (
        <div className="pt-1 border-t border-zinc-200/80">
          <p className="mt-2 font-heading text-[10.5px] font-bold uppercase tracking-[0.06em] text-zinc-500">
            Documentos adjuntos ({files.length})
          </p>
          <ul className="mt-1.5 space-y-1">
            {files.map((file, idx) => (
              <li key={`${file.name}-${idx}`} className="flex items-center gap-1.5 text-[12px] text-zinc-700">
                <FileText className="size-3 shrink-0 text-zinc-400" />
                <span className="truncate font-medium">{file.name}</span>
                <span className="shrink-0 text-[11px] tabular-nums text-zinc-400">({formatBytes(file.size)})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
