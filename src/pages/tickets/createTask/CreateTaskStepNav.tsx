import { Check } from "lucide-react";
import { CREATE_TASK_STEPS, type CreateTaskStep } from "./createTaskModel";

interface CreateTaskStepNavProps {
  step: CreateTaskStep;
  onSelect: (step: CreateTaskStep) => void;
}

/** Barra de pasos: el activo resalta y el ya hecho muestra una marca. */
export function CreateTaskStepNav({ step, onSelect }: CreateTaskStepNavProps) {
  return (
    <nav
      aria-label="Pasos de creación de tarea"
      className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-zinc-50 border border-zinc-200/80"
    >
      {CREATE_TASK_STEPS.map((s) => {
        const isActive = step === s.id;
        const isCompleted = step > s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect(s.id)}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-all ${
              isActive
                ? "bg-white shadow-2xs border border-zinc-200 text-zinc-900"
                : "hover:bg-white/60 text-zinc-600 cursor-pointer"
            }`}
          >
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold transition-colors ${
                isActive
                  ? "bg-brand-red text-white shadow-2xs"
                  : isCompleted
                    ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                    : "bg-zinc-200/80 text-zinc-500"
              }`}
            >
              {isCompleted ? <Check className="size-3.5" strokeWidth={2.5} /> : s.id + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p
                className={`font-heading text-[12px] font-bold leading-tight truncate ${isActive ? "text-zinc-900" : "text-zinc-600"}`}
              >
                {s.title}
              </p>
              <p className="text-[10.5px] text-zinc-400 leading-tight truncate hidden sm:block">{s.subtitle}</p>
            </div>
          </button>
        );
      })}
    </nav>
  );
}
