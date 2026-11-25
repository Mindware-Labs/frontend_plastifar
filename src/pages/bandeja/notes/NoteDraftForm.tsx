import type { RefObject } from "react";
import { TEXTAREA_AUTO_GROW_CLASS, TEXTAREA_ONE_LINE_MIN_PX } from "../../../components/ui/Field";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { autoResizeTextarea } from "../../../lib/autoResizeTextarea";

const NOTE_MAX_LENGTH = 4000;
/** Desde aquí se muestra el contador en teléfono, donde no hay espacio para tenerlo siempre. */
const COUNTER_FROM = 3500;

/** Misma gramática que TextAreaField autoGrow: una línea al inicio, crece sin scroll interno. */
const NOTE_TEXTAREA_CLASS = `w-full rounded-edge border bg-white px-3 py-2.5 text-[13px] leading-relaxed text-ink outline-none max-sm:min-h-[104px]
  transition-[height,border-color,box-shadow] duration-200 ease-plf-spring motion-reduce:transition-none placeholder:text-faint
  border-line-strong hover:border-hairline-hover focus:border-brand-red focus:ring-3 focus:ring-brand-red/10 shadow-2xs
  ${TEXTAREA_AUTO_GROW_CLASS}`;

const VARIANT_CLASS = {
  popover: {
    body: "flex flex-col gap-1.5",
    actions: "flex items-center gap-1.5 max-sm:w-full max-sm:gap-2",
    cancel:
      "h-7 rounded-lg px-2 text-[11px] font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors max-sm:h-11 max-sm:flex-1 max-sm:border max-sm:border-zinc-200 max-sm:bg-white max-sm:text-[14px]",
    save: `h-7 rounded-lg border border-zinc-900 bg-zinc-900 px-2.5 text-[11px] font-semibold text-white max-sm:h-11 max-sm:flex-1 max-sm:text-[14px]
                        shadow-2xs outline-none transition-all hover:bg-zinc-800 disabled:opacity-40 active:scale-95`,
  },
  panel: {
    body: "flex flex-col gap-2 px-4 pb-3 pt-0 max-sm:px-3",
    actions: "flex gap-2 max-sm:w-full",
    cancel:
      "h-7.5 rounded-lg px-2.5 text-[11.5px] font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer max-sm:h-11 max-sm:flex-1 max-sm:border max-sm:border-zinc-200 max-sm:bg-white max-sm:text-[14px]",
    save: `h-7.5 rounded-lg border border-zinc-900 bg-zinc-900 px-3 text-[11.5px] font-semibold text-white shadow-2xs max-sm:h-11 max-sm:flex-1 max-sm:text-[14px]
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
  const phone = useIsMobile(639);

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
        placeholder={phone ? "Escribe una nota para el equipo…" : "Escribe una nota para el equipo… (Ctrl+Enter para guardar)"}
        rows={1}
        maxLength={NOTE_MAX_LENGTH}
        className={NOTE_TEXTAREA_CLASS}
      />
      {error && <span className="text-[11px] font-medium text-brand-red-dark max-sm:text-[12.5px]">{error}</span>}
      {draft.length >= COUNTER_FROM && (
        <span className="self-end text-[11.5px] tabular-nums text-zinc-400 sm:hidden">
          {draft.length}/{NOTE_MAX_LENGTH}
        </span>
      )}
      <div className="flex items-center justify-between pt-0.5 max-sm:pt-1">
        <span className="text-[11px] text-zinc-400 max-sm:hidden">Ctrl+Enter para guardar</span>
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
