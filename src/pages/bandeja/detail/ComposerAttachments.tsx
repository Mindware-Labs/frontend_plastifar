import { Paperclip, X } from "lucide-react";
import { useRef } from "react";
import { AnimatedCheckIcon } from "../../../components/ui/AnimatedCheckIcon";
import { formatBytes } from "../../../lib/format";

interface ComposerFileListProps {
  files: File[];
  onRemove: (position: number) => void;
  /** reply: respuesta o reenvío; compose: correo nuevo, sin fondo y con el tamaño tras un punto. */
  variant?: "reply" | "compose";
}

/** Archivos ya adjuntos al correo, cada uno con su acción de quitar. */
export function ComposerFileList({ files, onRemove, variant = "reply" }: ComposerFileListProps) {
  if (files.length === 0) return null;
  const isReply = variant === "reply";
  return (
    <div className={`flex shrink-0 flex-wrap gap-1.5 border-t border-zinc-100 px-4 py-2${isReply ? " bg-zinc-50/30" : ""}`}>
      {files.map((file, position) => (
        <span
          key={`${file.name}-${position}`}
          className="animate-plf-check-in inline-flex items-center gap-1.5 rounded-md border border-emerald-200/80 bg-emerald-50/50 px-2.5 py-1 text-[11.5px] font-medium text-emerald-950 shadow-2xs"
        >
          <span
            className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-3xs animate-plf-check-breathe"
            title="Adjuntado correctamente"
          >
            <AnimatedCheckIcon size={10} strokeWidth={3} />
          </span>
          <span className="max-w-[160px] truncate">{file.name}</span>
          {isReply ? (
            <span className="text-zinc-400 text-[10.5px] tabular-nums">{formatBytes(file.size)}</span>
          ) : (
            <span className="text-zinc-400">· {formatBytes(file.size)}</span>
          )}
          <button
            type="button"
            onClick={() => onRemove(position)}
            aria-label={`Quitar ${file.name}`}
            className={`text-zinc-400 transition-colors hover:text-brand-red${isReply ? " ml-0.5" : ""} cursor-pointer max-sm:-m-2 max-sm:p-2`}
          >
            <X className="h-3 w-3 max-sm:size-3.5" />
          </button>
        </span>
      ))}
    </div>
  );
}

interface AttachButtonProps {
  justAttached: boolean;
  exiting: boolean;
  onFiles: (files: File[]) => void;
}

/** Botón «Adjuntar» con su selector oculto; confirma en verde lo recién agregado. */
export function ComposerAttachButton({ justAttached, exiting, onFiles }: AttachButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label="Adjuntar archivos"
        title="Adjuntar archivos"
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium shadow-2xs outline-none transition-all duration-300 cursor-pointer max-sm:size-8 max-sm:justify-center max-sm:px-0 ${
          justAttached
            ? exiting
              ? "border-emerald-200 bg-emerald-50/40 text-emerald-600 ring-1 ring-emerald-100/50"
              : "border-emerald-300 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-200/70 font-semibold"
            : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-zinc-400/20"
        }`}
      >
        {justAttached ? (
          <span className={`inline-flex items-center gap-1.5 ${exiting ? "animate-plf-check-out" : "animate-plf-check-in"}`}>
            <span className="flex size-3.5 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 animate-plf-check-breathe">
              <AnimatedCheckIcon size={11} strokeWidth={3} />
            </span>
            <span className="max-sm:sr-only">¡Adjuntado!</span>
          </span>
        ) : (
          <>
            <Paperclip className="h-3.5 w-3.5 text-zinc-500" />
            <span className="max-sm:sr-only">Adjuntar</span>
          </>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(event) => {
          onFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </>
  );
}
