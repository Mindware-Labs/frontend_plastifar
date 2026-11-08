import { FileSpreadsheet } from "lucide-react";
import { EnterpriseFormDraftBadge } from "../../../components/app/EnterpriseFormDraftBadge";
import { Button } from "../../../components/ui/Button";
import type { EnterpriseFormPickerKey } from "../../../lib/enterpriseFormDrafts";
import type { FormScope } from "./formScope";
import type { OfficialFormEntry } from "./officialFormsCatalog";

interface OfficialFormsGridProps {
  scope: Pick<FormScope, "kind" | "label">;
  forms: OfficialFormEntry[];
  suggested: string | null | undefined;
  /** Motivo del ticket, para explicar por qué se recomienda un formato. */
  topicName: string | null | undefined;
  writable: Record<EnterpriseFormPickerKey, boolean>;
  draftKeys: ReadonlySet<EnterpriseFormPickerKey>;
  /** Entrada escalonada al llegar desde la portada de borradores. */
  staggerIn: boolean;
  onStart: (pickerKey: EnterpriseFormPickerKey) => void;
}

/** Sin formularios registrados: los cuatro formatos oficiales, con el sugerido por el motivo primero. */
export function OfficialFormsGrid({
  scope,
  forms,
  suggested,
  topicName,
  writable,
  draftKeys,
  staggerIn,
  onStart,
}: OfficialFormsGridProps) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-2xs">
      <div className="flex flex-col items-center text-center">
        <div className="flex size-11 items-center justify-center rounded-xl bg-brand-red/10 text-brand-red">
          <FileSpreadsheet className="size-5" />
        </div>
        <h3 className="mt-3 text-base font-semibold text-zinc-900">
          {scope.kind === "task"
            ? "Formularios del Ciclo de Vida de la Tarea"
            : "Formularios del Ciclo de Vida del Ticket"}
        </h3>
        <p className="mt-1 max-w-xl text-xs text-zinc-500 leading-relaxed">
          Integra los procesos y formatos oficiales de Plastifar directamente en esta {scope.label}.
          Puedes iniciar el formulario correspondiente ahora o dejarlo como borrador y completarlo
          más adelante.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {forms.map((form, formIndex) => {
          const isRecommended = form.key === suggested;
          const hasDraft = draftKeys.has(form.key);
          const Icon = form.icon;
          return (
            <div
              key={form.key}
              className={`flex flex-col justify-between rounded-xl border p-4.5 transition-all ${
                isRecommended
                  ? "border-brand-red/40 bg-brand-red/5 ring-1 ring-brand-red/30 shadow-xs"
                  : hasDraft
                    ? "border-brand-red/25 bg-brand-red/[0.03] ring-1 ring-brand-red/10 hover:border-brand-red/35"
                    : "border-zinc-200 bg-white hover:border-zinc-300"
              } ${staggerIn ? "animate-plf-list-row-in" : ""}`}
              style={staggerIn ? { animationDelay: `${formIndex * 45}ms` } : undefined}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className={`font-heading text-[10.5px] font-bold uppercase tracking-wider ${form.codeColor}`}>
                    {form.code}
                  </span>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {isRecommended ? (
                      <span className="inline-flex items-center rounded-md border border-brand-red/20 bg-brand-red/10 px-2.5 py-0.5 text-xs font-semibold text-brand-red">
                        Recomendado según el motivo
                      </span>
                    ) : null}
                    {hasDraft ? <EnterpriseFormDraftBadge /> : null}
                  </div>
                </div>
                <h4 className="mt-1.5 text-sm font-semibold text-zinc-900">{form.title}</h4>
                <p className="mt-1 text-xs text-zinc-500 leading-relaxed">{form.description}</p>
                {isRecommended && topicName ? (
                  <p className="mt-2 text-[11.5px] font-medium text-brand-red/90 leading-snug">
                    Formato oficial sugerido para casos clasificados como {topicName}.
                  </p>
                ) : null}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                <span className="text-[11px] text-zinc-400">{form.dept}</span>
                <Button
                  size="sm"
                  variant={isRecommended ? "primary" : "secondary"}
                  disabled={!writable[form.key]}
                  onClick={() => onStart(form.key)}
                  className={isRecommended ? "font-heading font-semibold" : undefined}
                >
                  <Icon className="size-3.5" />
                  {form.btnLabel}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
