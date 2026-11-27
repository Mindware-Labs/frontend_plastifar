import { AlertCircle, List, ListChecks, ListOrdered, NotebookPen } from "lucide-react";
import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { continueList, toggleList, type ListKind, type TextEdit } from "../../lib/textList";

const MIN_HEIGHT = 96;
const MAX_HEIGHT = 240;

const TOOLS: { kind: ListKind; label: string; icon: typeof List }[] = [
  { kind: "bullet", label: "Lista de puntos", icon: List },
  { kind: "number", label: "Pasos numerados", icon: ListOrdered },
  { kind: "check", label: "Lista de verificación", icon: ListChecks },
];

interface InstructionsFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  maxLength?: number;
  error?: string;
}

/** Instrucciones en texto plano con listas de un clic, Enter que las continúa y alto que crece hasta un tope. */
export function InstructionsField({
  id,
  value,
  onChange,
  label = "Descripción e instrucciones",
  placeholder = "Detalla qué debe hacer quien reciba la tarea…",
  maxLength = 8000,
  error,
}: InstructionsFieldProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const pending = useRef<{ start: number; end: number } | null>(null);

  useLayoutEffect(() => {
    const area = ref.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${Math.min(Math.max(area.scrollHeight, MIN_HEIGHT), MAX_HEIGHT)}px`;
    // El cursor se repone después de que React escribe el texto nuevo.
    if (pending.current) {
      area.focus();
      area.setSelectionRange(pending.current.start, pending.current.end);
      pending.current = null;
    }
  }, [value]);

  const apply = (edit: TextEdit) => {
    if (edit.text.length > maxLength) return;
    pending.current = { start: edit.start, end: edit.end };
    onChange(edit.text);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const plainEnter = event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.metaKey;
    if (!plainEnter || event.nativeEvent.isComposing) return;
    const area = event.currentTarget;
    if (area.selectionStart !== area.selectionEnd) return;
    const edit = continueList(area.value, area.selectionStart);
    if (!edit) return;
    event.preventDefault();
    apply(edit);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-heading text-[11.5px] font-semibold text-faint">
        {label}
        <span className="ml-1 text-brand-red">*</span>
      </label>

      <div
        className={`overflow-hidden rounded-card border bg-white transition-[border-color,box-shadow] duration-200 focus-within:ring-3 ${
          error
            ? "border-brand-red focus-within:ring-brand-red/12"
            : "border-line-strong hover:border-hairline-hover focus-within:border-brand-red focus-within:ring-brand-red/10"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-line-soft bg-canvas/60 px-2 py-1">
          <span className="flex items-center gap-1.5 pl-1 text-[11px] font-medium text-subtle">
            <NotebookPen aria-hidden className="size-3.5 text-faint" />
            Instrucciones
          </span>
          <div role="toolbar" aria-label="Formato de las instrucciones" className="flex items-center gap-0.5">
            {TOOLS.map(({ kind, label: toolLabel, icon: Icon }) => (
              <button
                key={kind}
                type="button"
                title={toolLabel}
                aria-label={toolLabel}
                // No quita el foco: la lista se aplica donde está el cursor.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  const area = ref.current;
                  if (area) apply(toggleList(value, area.selectionStart, area.selectionEnd, kind));
                }}
                className="flex size-9 cursor-pointer items-center justify-center rounded-edge text-subtle outline-none transition-colors hover:bg-white hover:text-ink hover:shadow-2xs focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-95 sm:size-7"
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        </div>

        <textarea
          ref={ref}
          id={id}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className="block w-full resize-none overflow-y-auto bg-transparent px-3 py-2.5 text-[12.5px] leading-relaxed text-ink outline-none placeholder:text-faint [scrollbar-width:thin]"
        />

        <div className="flex items-center justify-between gap-3 border-t border-line-soft px-3 py-1.5 text-[11px] text-faint">
          <span>Enter continúa la lista; sobre una marca vacía la termina.</span>
          <span className={`shrink-0 tabular-nums ${value.length > maxLength - 500 ? "font-medium text-brand-red" : ""}`}>
            {value.length} / {maxLength}
          </span>
        </div>
      </div>

      {error && (
        <p className="flex items-start gap-1.5 text-[11px] font-medium text-brand-red-dark">
          <AlertCircle className="mt-px size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
