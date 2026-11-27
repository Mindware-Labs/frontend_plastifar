import { Check } from "lucide-react";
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

/** Lista buscable de plantillas; un clic llena la tarea. */
export function TemplateChooser({ templates, selectedId, inTicket, onSelect }: TemplateChooserProps) {
  const [search, setSearch] = useState("");
  if (templates === null) return <p className="text-[12.5px] text-subtle">Cargando las plantillas…</p>;
  if (templates.length === 0) {
    return <p className="text-[12.5px] text-subtle">Todavía no hay plantillas. Créala desde cero o añade una en Tareas › Plantillas.</p>;
  }
  const shown = filterTemplates(templates, search);

  return (
    <div id="new-task-template" className="space-y-1.5">
      <SearchInput value={search} onChange={setSearch} placeholder="Buscar plantilla…" />
      <ul className="max-h-52 divide-y divide-line-soft overflow-y-auto rounded-edge border border-line bg-white">
        {shown.length === 0 && <li className="px-3 py-2 text-[12px] text-subtle">Ninguna plantilla coincide.</li>}
        {shown.map((template) => {
          const selected = template.id === selectedId;
          return (
            <li key={template.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(template)}
                className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left hover:bg-fill ${selected ? "bg-brand-red/[0.04]" : ""}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[12.5px] font-medium text-ink">{template.title}</span>
                  <span className="block text-[11.5px] text-subtle">
                    {!inTicket && `${template.departmentName ?? "Departamento del ticket"} · `}
                    {template.slaPolicyName ?? "Sin SLA asignado"}
                  </span>
                </span>
                {selected && <Check aria-hidden className="size-4 shrink-0 text-brand-red" />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
