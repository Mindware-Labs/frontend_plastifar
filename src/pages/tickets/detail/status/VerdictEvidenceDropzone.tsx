import { Upload } from "lucide-react";
import { useRef, type DragEvent } from "react";
import { TicketPendingFileList } from "../../../../components/app/TicketPendingFileList";
import { AnimatedCheckIcon } from "../../../../components/ui/AnimatedCheckIcon";
import type { TicketStatusUpdateFlow } from "./useTicketStatusUpdate";

/** Carga de evidencias del cierre, con el mismo diseño que CompleteTaskModal. */
export function VerdictEvidenceDropzone({ flow }: { flow: TicketStatusUpdateFlow }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { isShowing: showAttached, isExiting: attachedExiting } = flow.verdictFeedback;
  const count = flow.verdictAttachments.length;

  const stopEvent = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-heading text-[11px] font-semibold text-zinc-500">Archivos de evidencia (opcional)</span>
        <span className="text-[11px] text-zinc-400">Máx. 10 MB por archivo</span>
      </div>

      <input
        ref={inputRef}
        id="verdict-attachment-input"
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          flow.addVerdictFiles(e.target.files);
          if (inputRef.current) inputRef.current.value = "";
        }}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          stopEvent(e);
          flow.setIsDraggingVerdict(true);
        }}
        onDragLeave={(e) => {
          stopEvent(e);
          flow.setIsDraggingVerdict(false);
        }}
        onDrop={(e) => {
          stopEvent(e);
          flow.setIsDraggingVerdict(false);
          flow.addVerdictFiles(e.dataTransfer.files);
        }}
        className={`group relative flex h-[106px] min-h-[106px] w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-3 transition-colors duration-300 outline-none ${
          showAttached
            ? attachedExiting
              ? "border-emerald-200 bg-emerald-50/25"
              : "border-emerald-400 bg-emerald-50/60 ring-2 ring-emerald-100/80"
            : flow.isDraggingVerdict
              ? "border-brand-red bg-brand-red/5 ring-2 ring-brand-red/20"
              : "border-zinc-200 bg-zinc-50/50 hover:border-brand-red/40 hover:bg-brand-red/5"
        }`}
      >
        {showAttached ? (
          <div
            className={`flex flex-col items-center justify-center text-center ${
              attachedExiting ? "animate-plf-check-out" : "animate-plf-check-in"
            }`}
          >
            <div className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 ring-2 ring-emerald-200/70 shadow-3xs animate-plf-check-breathe">
              <AnimatedCheckIcon size={16} strokeWidth={2.8} />
            </div>
            <p className="mt-1.5 max-w-[360px] truncate font-heading text-[12px] font-bold text-emerald-700 leading-tight">
              ¡{count === 1 ? "Archivo adjuntado correctamente" : `${count} archivos adjuntados correctamente`}!
            </p>
            <p className="mt-0.5 max-w-[360px] truncate text-[11px] text-emerald-600/80 leading-tight">
              Haz clic o arrastra para añadir más si lo deseas
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center transition-opacity duration-300">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 transition-transform group-hover:scale-105">
              <Upload className="size-4" />
            </div>
            <p className="mt-1.5 max-w-[360px] truncate font-heading text-[12px] font-semibold text-zinc-700 leading-tight">
              Haz clic para adjuntar evidencias
            </p>
            <p className="mt-0.5 max-w-[360px] truncate text-[11px] text-zinc-400 leading-tight">
              Imágenes (PNG, JPG), reportes en PDF, hojas de Excel, etc.
            </p>
          </div>
        )}
      </button>

      <TicketPendingFileList
        files={flow.verdictAttachments}
        onChange={flow.setVerdictAttachments}
        className="pt-1"
        onRemove={flow.clearError}
      />
    </div>
  );
}
