import { Eye, EyeOff } from "lucide-react";
import { Switch } from "../../../components/ui/Switch";

/** Interruptor que dice, con palabras, qué pasa con la plantilla en cada posición. */
export function TemplateAvailability({ active, onChange }: { active: boolean; onChange: (active: boolean) => void }) {
  const Icon = active ? Eye : EyeOff;

  return (
    <div
      onClick={() => onChange(!active)}
      className={`flex cursor-pointer items-start gap-3 rounded-card border p-3 transition-colors duration-200 ${
        active ? "border-brand-red/30 bg-brand-red/[0.03]" : "border-line bg-canvas/60"
      }`}
    >
      <span
        aria-hidden
        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
          active ? "bg-brand-red/10 text-brand-red" : "bg-zinc-100 text-zinc-500"
        }`}
      >
        <Icon className="size-4" strokeWidth={2.25} />
      </span>
      <div className="min-w-0 flex-1" aria-live="polite">
        <p className="font-heading text-[12.5px] font-semibold text-ink">
          {active ? "Disponible para crear tareas" : "Oculta al crear tareas"}
        </p>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-subtle">
          {active
            ? "Aparece en «Nueva tarea › Desde plantilla», tanto dentro de un ticket como en el menú Tareas, para que cualquiera la use."
            : "Nadie la verá en la lista de «Nueva tarea». Se guarda aquí para activarla cuando haga falta, y las tareas ya creadas con ella no cambian."}
        </p>
      </div>
      <Switch checked={active} label="Disponible para crear tareas" onChange={onChange} />
    </div>
  );
}
