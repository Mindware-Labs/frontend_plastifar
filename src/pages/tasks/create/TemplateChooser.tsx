import { Check, FileText, Timer } from "lucide-react";
import { useState } from "react";
import { SearchInput } from "../../../components/ui/SearchInput";
import type { TaskTemplate } from "../../../types/tasks";
import { filterTemplates } from "./newTaskModel";

interface TemplateChooserProps {
  templates: TaskTemplate[] | null;
  selectedId: number | null;
  /** Dentro de un ticket el departamento de la plantilla no aplica. */
  inTicket: boolean;
  onSelect: (template: TaskTemplate) => void;
}

/** Lista buscable de plantillas, con alto máximo y desplazamiento propio; un clic llena la tarea. */
export function TemplateChooser({ templates, selectedId, inTicket, onSelect }: TemplateChooserProps) {
  const [search, setSearch] = useState("");
  if (templates === null) return <p className="text-[12.5px] text-subtle">Cargando las plantillas…</p>;
  if (templates.length === 0) {
    return <p className="text-[12.5px] text-subtle">Todavía no hay plantillas. Créala desde cero o añade una en Tareas › Plantillas.</p>;
  }
  const shown = filterTemplates(templates, search);

  return (
    <div id="new-task-template" className="space-y-2">
      <SearchInput value={search} onChange={setSearch} placeholder="Buscar plantilla…" />

      <div className="overflow-hidden rounded-card border border-line bg-canvas/60">
        <ul className="max-h-[17rem] space-y-1 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]">
          {shown.length === 0 && <li className="px-3 py-4 text-center text-[12px] text-subtle">Ninguna plantilla coincide.</li>}
          {shown.map((template) => {
            const selected = template.id === selectedId;
            const details = [
              inTicket ? null : (template.departmentName ?? "Departamento del ticket"),
              template.slaPolicyName ?? "Sin SLA asignado",
              template.attachments.length > 0 ? `Adjuntos: ${template.attachments.length}` : null,
            ].filter(Boolean);
            return (
              <li key={template.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(template)}
                  className={`group flex w-full cursor-pointer items-center gap-3 rounded-edge border px-2.5 py-2 text-left outline-none transition-[background-color,border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-brand-red/25 ${
                    selected
                      ? "border-brand-red/45 bg-white shadow-2xs ring-2 ring-brand-red/10"
                      : "border-transparent bg-white/70 hover:border-line hover:bg-white hover:shadow-card"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 ${
                      selected
                        ? "bg-brand-red text-white"
                        : "bg-zinc-100 text-zinc-500 group-hover:bg-brand-red/10 group-hover:text-brand-red"
                    }`}
                  >
                    <FileText className="size-4" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-[12.5px] font-semibold text-ink">{template.title}</span>
                    <span className="mt-0.5 flex items-start gap-1 text-[11.5px] leading-4 text-subtle">
                      <Timer aria-hidden className="mt-0.5 size-3 shrink-0 text-faint" />
                      <span className="min-w-0 break-words">{details.join(" · ")}</span>
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
                      selected ? "border-brand-red bg-brand-red text-white" : "border-zinc-300 bg-white group-hover:border-brand-red/50"
                    }`}
                  >
                    {selected && <Check className="size-3 animate-plf-apple-pop" strokeWidth={3} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="border-t border-line-soft bg-white px-3 py-1.5 text-[11px] tabular-nums text-faint">
          {shown.length} {shown.length === 1 ? "plantilla" : "plantillas"}
          {shown.length > 4 && " · desplázate para ver todas"}
        </p>
      </div>
    </div>
  );
}
