import { FileText, Undo2, X } from "lucide-react";
import { useState } from "react";
import { useController, useWatch, type Control } from "react-hook-form";
import { TaskEvidenceUpload } from "../../../components/app/TaskEvidenceUpload";
import { formatBytes } from "../../../lib/format";
import { EVIDENCE_ACCEPT, evidenceFileProblem } from "../../../lib/hcaEvidence";
import type { HcaFormValues } from "./hcaSchema";

/** Archivos de una acción: los guardados (se quitan al guardar) y los nuevos por subir. */
export function EvidenceFilesField({ control, index }: { control: Control<HcaFormValues>; index: number }) {
  const files = useController({ control, name: `planItems.${index}.evidenceFiles` }).field;
  const removed = useController({ control, name: `planItems.${index}.removedEvidenceIds` }).field;
  const saved = useWatch({ control, name: `planItems.${index}.evidence` }) ?? [];
  const [problem, setProblem] = useState<string | null>(null);
  const removedIds = removed.value ?? [];

  return (
    <div className="mt-2.5 space-y-2">
      {saved.length > 0 && (
        <ul className="space-y-1.5">
          {saved.map((file) => {
            const gone = removedIds.includes(file.id);
            return (
              <li
                key={file.id}
                className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-[12px]"
              >
                <FileText className="size-3.5 shrink-0 text-zinc-400" aria-hidden />
                <span className={`min-w-0 flex-1 truncate font-medium ${gone ? "text-faint line-through" : "text-zinc-800"}`}>
                  {file.fileName}
                </span>
                <span className="shrink-0 text-[11px] tabular-nums text-faint">
                  {gone ? "Se quitará al guardar" : formatBytes(file.sizeBytes)}
                </span>
                <button
                  type="button"
                  onClick={() => removed.onChange(gone ? removedIds.filter((id) => id !== file.id) : [...removedIds, file.id])}
                  title={gone ? "Conservar archivo" : "Quitar archivo"}
                  aria-label={`${gone ? "Conservar" : "Quitar"} ${file.fileName}`}
                  className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-faint hover:bg-zinc-100 hover:text-zinc-800"
                >
                  {gone ? <Undo2 className="size-3" /> : <X className="size-3" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <TaskEvidenceUpload
        files={files.value ?? []}
        onFilesChange={files.onChange}
        onReportError={setProblem}
        validate={evidenceFileProblem}
        accept={EVIDENCE_ACCEPT}
        label="Fotos, videos y archivos (opcional)"
        limitHint="Fotos y archivos 10 MB · videos 100 MB"
        dropzoneTitle="Haz clic o arrastra fotos, videos o archivos"
        dropzoneHint="Se suben al guardar la HCA"
      />
      {problem && (
        <p role="alert" className="text-[11px] font-medium leading-snug text-brand-red-dark">
          {problem}
        </p>
      )}
    </div>
  );
}
