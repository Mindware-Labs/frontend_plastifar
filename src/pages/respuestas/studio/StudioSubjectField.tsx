import { Bookmark } from "lucide-react";
import { SUBJECT_MAX_LENGTH } from "./studioModel";

interface StudioSubjectFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function StudioSubjectField({ value, onChange }: StudioSubjectFieldProps) {
  return (
    <div className="border-b border-line px-6 py-3.5 max-sm:px-4">
      <div className="flex items-center justify-between">
        <label
          htmlFor="canned-subject"
          className="flex items-center gap-2 font-heading text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink"
        >
          <span
            aria-hidden
            className="flex size-5 shrink-0 items-center justify-center rounded-md bg-brand-red/10 text-brand-red"
          >
            <Bookmark className="size-3" strokeWidth={2.25} />
          </span>
          <span>Asunto sugerido (opcional)</span>
        </label>
      </div>
      <input
        id="canned-subject"
        value={value}
        maxLength={SUBJECT_MAX_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ej. Solicitud de Información · Plastifar"
        className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13px] font-medium text-ink shadow-2xs outline-none transition-colors placeholder:font-normal placeholder:text-zinc-400 hover:border-zinc-300 focus:border-zinc-300 focus:ring-2 focus:ring-brand-red/25"
      />
    </div>
  );
}
