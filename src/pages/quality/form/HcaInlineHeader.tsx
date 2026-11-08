import { ArrowLeft } from "lucide-react";
import { FormCodeTag } from "../../../components/ui/FormCodeTag";

interface HcaInlineHeaderProps {
  stepHint: string;
  title: string;
  /** «CÓDIGO · asunto» del caso; se muestra solo el código. */
  fixedTicketLabel: string | undefined;
  onBack: () => void;
}

/** Cabecera del formulario en modo página: volver, formato, paso y código del caso. */
export function HcaInlineHeader({ stepHint, title, fixedTicketLabel, onBack }: HcaInlineHeaderProps) {
  return (
    <div className="border-b border-zinc-200/80 bg-white px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50/60 text-zinc-600 shadow-2xs hover:bg-zinc-100 transition-colors cursor-pointer"
            aria-label="Volver a formularios"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <FormCodeTag code="PF-FOR-109" />
              <span className="text-xs text-zinc-500">{stepHint}</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-zinc-900 font-heading truncate mt-0.5">{title}</h2>
          </div>
        </div>
        {fixedTicketLabel && (
          <div className="hidden sm:flex shrink-0 items-center gap-2 rounded-lg border border-zinc-200/90 bg-zinc-50/70 px-3 py-1.5 text-xs text-zinc-700">
            <span className="font-semibold text-zinc-500">Caso</span>
            <span className="font-mono font-bold truncate max-w-[220px]">{fixedTicketLabel.split(" · ")[0]}</span>
          </div>
        )}
      </div>
    </div>
  );
}
