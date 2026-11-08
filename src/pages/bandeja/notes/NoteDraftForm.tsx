import type { RefObject } from "react";
import { TEXTAREA_AUTO_GROW_CLASS, TEXTAREA_ONE_LINE_MIN_PX } from "../../../components/ui/Field";
import { autoResizeTextarea } from "../../../lib/autoResizeTextarea";

/** Misma gramática que TextAreaField autoGrow: una línea al inicio, crece sin scroll interno. */
const NOTE_TEXTAREA_CLASS = `w-full rounded-edge border bg-white px-3 py-2.5 text-[13px] leading-relaxed text-ink outline-none
  transition-[height,border-color,box-shadow] duration-200 ease-plf-spring motion-reduce:transition-none placeholder:text-faint
  border-line-strong hover:border-hairline-hover focus:border-brand-red focus:ring-3 focus:ring-brand-red/10 shadow-2xs
  ${TEXTAREA_AUTO_GROW_CLASS}`;

const VARIANT_CLASS = {
  popover: {
    body: "flex flex-col gap-1.5",
    actions: "flex items-center gap-1.5",
    cancel: "h-7 rounded-lg px-2 text-[11px] font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors",
    save: `h-7 rounded-lg border border-zinc-900 bg-zinc-900 px-2.5 text-[11px] font-semibold text-white
                        shadow-2xs outline-none transition-all hover:bg-zinc-800 disabled:opacity-40 active:scale-95`,
  },
  panel: {
    body: "flex flex-col gap-2 px-4 pb-3 pt-0",
    actions: "flex gap-2",
    cancel:
      "h-7.5 rounded-lg px-2.5 text-[11.5px] font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer",
    save: `h-7.5 rounded-lg border border-zinc-900 bg-zinc-900 px-3 text-[11.5px] font-semibold text-white shadow-2xs
                    transition-all hover:bg-zinc-800 active:scale-95 disabled:opacity-40 cursor-pointer`,
  },
};

interface NoteDraftFormProps {
  /** popover: dentro del panel de notas de la cabecera; panel: creador al pie de la conversación. */
  variant: keyof typeof VARIANT_CLASS;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  draft: string;
  onDraftChange: (draft: string) => void;
  error: string | null;
  busy: boolean;
  onSubmit: () => void;
  onCancel: () => void;
}

/** Texto de la nota, error del guardado y acciones; Ctrl+Enter guarda. */
export function NoteDraftForm({
  variant,
  textareaRef,
  draft,
  onDraftChange,
  error,
  busy,
  onSubmit,
  onCancel,
}: NoteDraftFormProps) {
  const classes = VARIANT_CLASS[variant];

  return (
    <div className={classes.body}>
      <textarea
        ref={textareaRef}
        value={draft}
        onChange={(event) => {
          onDraftChange(event.target.value);
          autoResizeTextarea(event.target, TEXTAREA_ONE_LINE_MIN_PX);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            onSubmit();
          }
        }}
        placeholder="Escribe una nota para el equipo… (Ctrl+Enter para guardar)"
        rows={1}
        maxLength={4000}
        className={NOTE_TEXTAREA_CLASS}
      />
      {error && <span className="text-[11px] font-medium text-brand-red-dark">{error}</span>}
      <div className="flex items-center justify-between pt-0.5">
        <span className="text-[11px] text-zinc-400">Ctrl+Enter para guardar</span>
        <div className={classes.actions}>
          <button type="button" onClick={onCancel} className={classes.cancel}>
            Cancelar
          </button>
          <button type="button" onClick={onSubmit} disabled={busy || !draft.trim()} className={classes.save}>
            {busy ? "Guardando…" : "Guardar nota"}
          </button>
        </div>
      </div>
    </div>
  );
}
