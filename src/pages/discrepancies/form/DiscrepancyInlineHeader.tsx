import { ArrowLeft, Building2 } from "lucide-react";
import { FormCodeTag } from "../../../components/ui/FormCodeTag";
import type { DiscrepancyStep } from "./useDiscrepancyDraft";

const STEP_SUBTITLES: Record<DiscrepancyStep, string> = {
  1: "Identificación y fecha de investigación",
  2: "Líneas en discrepancia y nota operativa",
  3: "Evaluación de 9 puntos de seguridad",
};

interface DiscrepancyInlineHeaderProps {
  step: DiscrepancyStep;
  title: string;
  /** Solo con un ticket ya rotulado se muestra el recuadro del caso. */
  showCase: boolean;
  caseCode: string;
  clientName: string | undefined;
  onBack: () => void;
}

/** Cabecera del formulario en modo página: volver, formato y paso, y el caso con su cliente. */
export function DiscrepancyInlineHeader({ step, title, showCase, caseCode, clientName, onBack }: DiscrepancyInlineHeaderProps) {
  return (
    <div className="border-b border-zinc-200/80 bg-white px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50/60 text-zinc-600 shadow-2xs hover:bg-zinc-100 hover:text-zinc-900 transition-colors focus:outline-hidden cursor-pointer"
            title="Volver a formularios"
            aria-label="Volver a formularios"
          >
            <ArrowLeft className="size-4 text-zinc-600" />
          </button>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <FormCodeTag code="PF-FOR-291" />
              <span className="text-xs font-heading font-medium text-zinc-500">{STEP_SUBTITLES[step]}</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-zinc-900 font-heading truncate leading-tight mt-0.5">{title}</h2>
          </div>
        </div>

        {showCase && (
          <div className="shrink-0 flex items-center gap-2 rounded-lg border border-zinc-200/90 bg-zinc-50/70 px-3 py-1.5 text-xs text-zinc-700 shadow-2xs">
            <span className="font-heading font-semibold text-zinc-500 text-xs">Caso:</span>
            <span className="font-mono text-xs font-bold text-zinc-900">{caseCode}</span>
            {clientName && (
              <>
                <span className="text-zinc-300">·</span>
                <span className="inline-flex items-center gap-1 text-xs text-zinc-600 font-medium truncate max-w-[180px] sm:max-w-[260px]">
                  <Building2 className="size-3 text-zinc-400 shrink-0" />
                  <span className="truncate">{clientName}</span>
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
