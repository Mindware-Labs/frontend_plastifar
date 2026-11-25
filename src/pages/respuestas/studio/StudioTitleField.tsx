import { PenLine } from "lucide-react";
import type { RefObject } from "react";
import { TITLE_MAX_LENGTH } from "./studioModel";

interface StudioTitleFieldProps {
  title: string;
  onChange: (value: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  autoFocus: boolean;
}

export function StudioTitleField({ title, onChange, inputRef, autoFocus }: StudioTitleFieldProps) {
  return (
    <div className="border-b border-line px-6 py-3.5 max-sm:px-4">
      <div className="flex items-center justify-between">
        <label
          htmlFor="canned-title"
          className="flex items-center gap-2 font-heading text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink"
        >
          <span
            aria-hidden
            className="flex size-5 shrink-0 items-center justify-center rounded-md bg-brand-red/10 text-brand-red"
          >
            <PenLine className="size-3" strokeWidth={2.25} />
          </span>
          <span>
            Nombre de la plantilla <span className="text-brand-red">*</span>
          </span>
        </label>
        <span className="font-heading text-[10.5px] font-bold tabular-nums text-zinc-400">
          {title.length}/100
        </span>
      </div>
      <input
        id="canned-title"
        ref={inputRef}
        value={title}
        maxLength={TITLE_MAX_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ej. Confirmación de entrega, Datos de cuenta bancaria..."
        className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13px] font-medium text-ink shadow-2xs outline-none transition-colors placeholder:font-normal placeholder:text-zinc-400 hover:border-zinc-300 focus:border-zinc-300 focus:ring-2 focus:ring-brand-red/25"
        autoFocus={autoFocus}
      />
    </div>
  );
}
