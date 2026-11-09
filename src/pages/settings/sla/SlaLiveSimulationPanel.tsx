import { X } from "lucide-react";
import type { DeadlineResult } from "../../../lib/sla";
import type { SlaPolicyType } from "../../../types/settings";
import { skippedPhrase, slaTimeFormat } from "./slaFormModel";

function SimulationRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5">
      <span className="font-heading text-[10.5px] font-semibold uppercase tracking-[0.06em] text-faint">
        {label}
      </span>
      <span className="text-[13px] font-semibold tabular-nums leading-snug text-zinc-900">{value}</span>
    </div>
  );
}

interface SlaLiveSimulationPanelProps {
  policyType: SlaPolicyType;
  now: Date;
  resolution: DeadlineResult;
  plazoLabel: string;
  onClose: () => void;
}

export function SlaLiveSimulationPanel({
  policyType,
  now,
  resolution,
  plazoLabel,
  onClose,
}: SlaLiveSimulationPanelProps) {
  const resolutionLabel =
    policyType === "Tarea" ? "Fecha límite estimada" : "Resolución estimada";
  const skipped = skippedPhrase(resolution);

  return (
    <div aria-labelledby="sla-sim-title" className="flex w-full flex-col">
      <div className="flex items-start justify-between gap-2 border-b border-zinc-200/90 pb-3">
        <div className="min-w-0">
          <p
            id="sla-sim-title"
            className="font-heading text-[11px] font-bold uppercase tracking-[0.08em] text-zinc-500"
          >
            Simulación en vivo
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
            Supone un {policyType === "Tarea" ? "registro de tarea" : "ticket"} creado ahora mismo.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-md p-1 text-faint transition-colors hover:bg-zinc-200/60 hover:text-zinc-700 cursor-pointer"
          aria-label="Ocultar simulación"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {resolution.impossible ? (
        <p className="py-3 text-[12px] leading-relaxed text-brand-red-dark">
          Con esta jornada no hay minutos laborables computables: el vencimiento nunca llegaría. Revisa
          horario y días marcados.
        </p>
      ) : (
        <dl className="divide-y divide-zinc-200/90" aria-live="polite">
          <SimulationRow label="Fecha de creación" value={slaTimeFormat.format(now)} />
          <SimulationRow label={resolutionLabel} value={slaTimeFormat.format(resolution.at)} />
          <SimulationRow label="Plazo configurado" value={plazoLabel} />
        </dl>
      )}

      {!resolution.impossible && skipped && (
        <p className="mt-3 border-t border-zinc-200/90 pt-3 text-[11px] leading-relaxed text-zinc-500">
          Hasta el cumplimiento se omiten {skipped}.
        </p>
      )}
    </div>
  );
}
