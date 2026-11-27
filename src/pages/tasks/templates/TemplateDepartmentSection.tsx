import { Building2, Ticket } from "lucide-react";
import { SelectField } from "../../../components/ui/Field";
import { SegmentedChoice } from "../../../components/ui/SegmentedChoice";

export type DepartmentSource = "ticket" | "fijo";

const SOURCES = [
  { value: "ticket" as const, label: "El del ticket", icon: Ticket },
  { value: "fijo" as const, label: "Uno fijo", icon: Building2 },
];

interface TemplateDepartmentSectionProps {
  source: DepartmentSource;
  onSourceChange: (source: DepartmentSource) => void;
  departmentId: string;
  onDepartmentChange: (departmentId: string) => void;
  departments: { value: string; label: string }[];
}

/** De dónde sale el departamento de las tareas: se hereda del ticket o la plantilla fija uno. */
export function TemplateDepartmentSection({
  source,
  onSourceChange,
  departmentId,
  onDepartmentChange,
  departments,
}: TemplateDepartmentSectionProps) {
  const inherited = source === "ticket";
  const Icon = inherited ? Ticket : Building2;

  return (
    <>
      <SegmentedChoice label="¿Qué departamento la atiende?" options={SOURCES} value={source} onChange={onSourceChange} />

      <div key={source} className="plf-results-in rounded-card border border-line bg-canvas/60 p-3">
        <div className="flex items-start gap-3">
          <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
            <Icon className="size-4" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <p className="font-heading text-[12.5px] font-semibold text-ink">
              {inherited ? "Hereda el departamento del ticket" : "Siempre propone el mismo departamento"}
            </p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-subtle">
              {inherited
                ? "La tarea queda en el departamento que atiende el ticket. Si se crea desde el menú Tareas sin ticket, habrá que elegirlo en ese momento."
                : "Se usa en el menú Tareas y en las tareas que generan los motivos. Al crearla a mano dentro de un ticket manda el del ticket."}
            </p>
          </div>
        </div>

        {!inherited && (
          <div id="template-department" className="mt-3">
            <SelectField
              size="sm"
              label="Departamento"
              required
              searchable
              wrapValue
              placeholder="Elige el departamento"
              value={departmentId}
              onChange={onDepartmentChange}
              options={departments}
            />
          </div>
        )}
      </div>
    </>
  );
}
