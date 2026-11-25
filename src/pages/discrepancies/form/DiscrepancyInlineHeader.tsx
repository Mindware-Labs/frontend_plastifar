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
    <div className="border-b border-line bg-white px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-zinc-50/60 text-subtle shadow-2xs hover:bg-zinc-100 hover:text-ink transition-colors focus:outline-hidden cursor-pointer"
            title="Volver a formularios"
            aria-label="Volver a formularios"
          >
            <ArrowLeft className="size-4 text-subtle" />
          </button>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <FormCodeTag code="PF-FOR-291" />
              <span className="text-xs font-heading font-medium text-faint">{STEP_SUBTITLES[step]}</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-ink font-heading truncate leading-tight mt-0.5">{title}</h2>
          </div>
        </div>

        {showCase && (
          <div className="hidden shrink-0 items-center gap-2 rounded-lg border border-line bg-zinc-50/70 px-3 py-1.5 text-xs text-zinc-700 shadow-2xs sm:flex">
            <span className="font-heading font-semibold text-faint text-xs">Caso:</span>
            <span className="font-mono text-xs font-bold text-ink">{caseCode}</span>
            {clientName && (
              <>
                <span className="text-zinc-300">·</span>
                <span className="inline-flex items-center gap-1 text-xs text-subtle font-medium truncate max-w-[180px] sm:max-w-[260px]">
                  <Building2 className="size-3 text-faint shrink-0" />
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
